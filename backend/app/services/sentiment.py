import json
import os
from datetime import datetime, timezone
from typing import List, Optional
import httpx
import yfinance as yf

from app.config import get_settings
from app.schemas.api_schemas import NewsItem, SentimentOverview
from app.services.cache import sentiment_cache

_finbert_pipeline = None
_finbert_error: Optional[str] = None


def _is_cloud_memory_constrained() -> bool:
    is_render = any(
        os.environ.get(k)
        for k in ("RENDER", "RENDER_SERVICE_ID", "RENDER_EXTERNAL_URL", "RENDER_INSTANCE_ID")
    )
    return is_render and os.environ.get("FORCE_LOCAL_TORCH", "").lower() != "true"


def _score_headlines_via_llm(titles: List[str], settings) -> Optional[tuple[list[dict], str]]:
    """Zero-RAM sentiment scoring via Groq or Gemini for 512MB cloud environments."""
    prompt = (
        "Classify each financial headline below as 'positive', 'negative', or 'neutral' with a confidence score 0.50-0.99.\n"
        'Return ONLY valid JSON: {"items": [{"label": "positive"|"negative"|"neutral", "score": 0.85}]}\n\n'
        f"Headlines ({len(titles)}):\n" + "\n".join(f"{i+1}. {t}" for i, t in enumerate(titles))
    )
    if settings.effective_groq_key:
        try:
            from app.services.groq_client import call_groq_json

            res = call_groq_json(prompt, max_tokens=600)
            items = res.get("items") or []
            if len(items) == len(titles):
                return items, f"Groq ({settings.groq_model})"
        except Exception:
            pass

    if settings.gemini_api_key.strip():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            resp = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0.0,
                ),
            )
            data = json.loads(resp.text)
            items = data.get("items") or []
            if len(items) == len(titles):
                return items, settings.gemini_model
        except Exception:
            pass

    return None


def _get_finbert():
    global _finbert_pipeline, _finbert_error
    if _is_cloud_memory_constrained():
        _finbert_error = "Disabled on 512MB cloud tier"
        return None
    if _finbert_pipeline is not None:
        return _finbert_pipeline
    if _finbert_error is not None:
        return None
    try:
        from transformers import pipeline

        settings = get_settings()
        _finbert_pipeline = pipeline(
            "sentiment-analysis",
            model=settings.finbert_model,
            tokenizer=settings.finbert_model,
            truncation=True,
            max_length=512,
        )
        return _finbert_pipeline
    except Exception as exc:
        _finbert_error = str(exc)
        return None


def _fetch_yfinance_news(ticker: str) -> List[dict]:
    try:
        tkr = yf.Ticker(ticker)
        raw_news = tkr.news or []
        items = []
        for entry in raw_news[:8]:
            content = entry.get("content", {}) if isinstance(entry.get("content"), dict) else {}
            title = entry.get("title") or content.get("title")
            if not title:
                continue
            publisher = (
                entry.get("publisher")
                or (content.get("provider") or {}).get("displayName")
                or "Financial News"
            )
            link = (
                entry.get("link")
                or (content.get("canonicalUrl") or {}).get("url")
                or (content.get("clickThroughUrl") or {}).get("url")
                or ""
            )
            pub_ts = entry.get("providerPublishTime")
            pub_str = None
            if pub_ts:
                pub_str = datetime.fromtimestamp(pub_ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
            elif content.get("pubDate"):
                pub_str = str(content.get("pubDate"))[:16].replace("T", " ") + " UTC"
            items.append(
                {
                    "title": title,
                    "publisher": publisher,
                    "link": link,
                    "published_at": pub_str,
                }
            )
        return items
    except Exception:
        return []


def _fetch_finnhub_news(ticker: str, api_key: str) -> List[dict]:
    if not api_key:
        return []
    try:
        now = datetime.now(timezone.utc).date()
        start = now.replace(day=max(1, now.day - 7))
        url = "https://finnhub.io/api/v1/company-news"
        params = {
            "symbol": ticker,
            "from": start.isoformat(),
            "to": now.isoformat(),
            "token": api_key,
        }
        resp = httpx.get(url, params=params, timeout=8.0)
        if resp.status_code != 200:
            return []
        data = resp.json()
        items = []
        for entry in data[:8]:
            if not entry.get("headline"):
                continue
            dt = entry.get("datetime")
            pub_str = (
                datetime.fromtimestamp(dt, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
                if dt
                else None
            )
            items.append(
                {
                    "title": entry["headline"],
                    "publisher": entry.get("source") or "Finnhub",
                    "link": entry.get("url") or "",
                    "published_at": pub_str,
                }
            )
        return items
    except Exception:
        return []


def _demo_news(ticker: str) -> List[dict]:
    return [
        {
            "title": f"{ticker} reports steady quarterly revenue growth amid enterprise demand",
            "publisher": "Demo Market Wire",
            "link": "",
            "published_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        },
        {
            "title": f"Analysts note margin pressure and macro uncertainty for {ticker} sector",
            "publisher": "Demo Financial Times",
            "link": "",
            "published_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        },
        {
            "title": f"{ticker} maintains full-year guidance while expanding R&D investment",
            "publisher": "Demo Street Journal",
            "link": "",
            "published_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        },
    ]


def analyze_news_sentiment(ticker: str, demo: bool = False) -> SentimentOverview:
    clean_ticker = ticker.strip().upper()
    cache_key = f"sent:{clean_ticker}:demo={demo}"
    if cache_key in sentiment_cache:
        return sentiment_cache[cache_key]

    settings = get_settings()
    if demo:
        raw_articles = _demo_news(clean_ticker)
    else:
        raw_articles = _fetch_yfinance_news(clean_ticker)
        if not raw_articles and settings.finnhub_api_key:
            raw_articles = _fetch_finnhub_news(clean_ticker, settings.finnhub_api_key)

    if not raw_articles:
        overview = SentimentOverview(
            model_used=settings.finbert_model,
            status="No recent news articles returned from provider.",
            overall_label="unavailable",
            average_score=None,
            articles=[],
        )
        sentiment_cache[cache_key] = overview
        return overview

    titles = [a["title"] for a in raw_articles]
    finbert = _get_finbert()
    model_label = settings.finbert_model
    status_label = "FinBERT active"

    if finbert is not None:
        preds = finbert(titles)
    else:
        llm_res = _score_headlines_via_llm(titles, settings)
        if llm_res is not None:
            preds, model_label = llm_res
            status_label = f"Cloud LLM Sentiment ({model_label})"
        else:
            articles = [
                NewsItem(
                    title=a["title"],
                    publisher=a["publisher"],
                    link=a["link"],
                    published_at=a["published_at"],
                    sentiment_label="unavailable",
                    sentiment_score=None,
                )
                for a in raw_articles
            ]
            overview = SentimentOverview(
                model_used=settings.finbert_model,
                status=f"Sentiment unavailable ({_finbert_error or 'model load failed'}). Headlines shown without scores.",
                overall_label="unavailable",
                average_score=None,
                articles=articles,
            )
            sentiment_cache[cache_key] = overview
            return overview

    pos_c = neg_c = neu_c = 0
    signed_scores = []
    articles_out: List[NewsItem] = []

    for art, pred in zip(raw_articles, preds):
        label = str(pred.get("label", "neutral")).lower()
        score = float(pred.get("score", 0.0))
        if label == "positive":
            pos_c += 1
            signed_scores.append(score)
        elif label == "negative":
            neg_c += 1
            signed_scores.append(-score)
        else:
            label = "neutral"
            neu_c += 1
            signed_scores.append(0.0)

        articles_out.append(
            NewsItem(
                title=art["title"],
                publisher=art["publisher"],
                link=art["link"],
                published_at=art["published_at"],
                sentiment_label=label,  # type: ignore[arg-type]
                sentiment_score=round(score, 3),
            )
        )

    avg = sum(signed_scores) / len(signed_scores) if signed_scores else 0.0
    if avg > 0.12:
        overall = "positive"
    elif avg < -0.12:
        overall = "negative"
    else:
        overall = "neutral"

    overview = SentimentOverview(
        model_used=model_label,
        status=status_label,
        overall_label=overall,  # type: ignore[arg-type]
        average_score=round(avg, 3),
        positive_count=pos_c,
        negative_count=neg_c,
        neutral_count=neu_c,
        articles=articles_out,
    )
    sentiment_cache[cache_key] = overview
    return overview
