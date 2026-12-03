import json
from typing import List, Literal
from pydantic import BaseModel

from app.config import get_settings
from app.schemas.api_schemas import (
    AdvisorResponse,
    MarketIntelligenceResponse,
    PredictionResponse,
)


class _GeminiAdvisorSchema(BaseModel):
    signal: Literal["BUY", "HOLD", "SELL", "INSUFFICIENT DATA"]
    summary: str
    bullish_factors: List[str]
    bearish_factors: List[str]
    risks: List[str]


def generate_advisor_signal(
    market: MarketIntelligenceResponse,
    prediction: PredictionResponse,
) -> AdvisorResponse:
    settings = get_settings()

    # Check completeness of evidence before calling LLM
    missing_pieces = []
    if not prediction.horizons or len(prediction.horizons) < 3:
        missing_pieces.append("ML horizon predictions (1D/5D/10D)")
    if market.technicals.rsi_14 is None or market.technicals.macd is None:
        missing_pieces.append("core technical indicators (RSI/MACD)")
    if not settings.gemini_api_key.strip() and not settings.effective_groq_key:
        missing_pieces.append("GEMINI_API_KEY or GROQ_STOCK_API_KEY configuration")

    if missing_pieces:
        return AdvisorResponse(
            ticker=market.ticker,
            is_demo=market.is_demo,
            signal="INSUFFICIENT DATA",
            evidence_status=f"Missing required evidence: {', '.join(missing_pieces)}.",
            llm_used="None (guardrail triggered)",
            summary=(
                "Cannot generate an AI Buy/Hold/Sell research signal because required "
                f"evidence is unavailable: {', '.join(missing_pieces)}."
            ),
            bullish_factors=[],
            bearish_factors=[],
            risks=[
                "Configure GEMINI_API_KEY in backend/.env to enable structured LLM synthesis.",
                "Never rely on incomplete model or market evidence.",
            ],
            disclaimer="Research & decision-support only. Not investment advice.",
        )

    evidence_payload = {
        "ticker": market.ticker,
        "company_name": market.company_name,
        "is_demo_data": market.is_demo,
        "latest_price": market.latest_price,
        "price_change_pct": market.price_change_pct,
        "technicals": market.technicals.model_dump(),
        "news_sentiment": {
            "overall_label": market.sentiment.overall_label,
            "average_score": market.sentiment.average_score,
            "positive_count": market.sentiment.positive_count,
            "negative_count": market.sentiment.negative_count,
            "neutral_count": market.sentiment.neutral_count,
            "sample_headlines": [a.title for a in market.sentiment.articles[:5]],
        },
        "ml_predictions": [
            {
                "horizon_days": h.horizon_days,
                "predicted_return_pct": h.predicted_return_pct,
                "prob_up_pct": h.prob_up,
                "uncertainty_band_pct": h.uncertainty_band_pct,
                "backtest_directional_accuracy_pct": h.backtest_directional_accuracy,
            }
            for h in prediction.horizons
        ],
    }

    prompt = (
        "You are a helpful stock research assistant explaining things to a beginner investor. "
        "Analyze ONLY the verified JSON evidence below.\n"
        "STRICT RULES:\n"
        "1. NEVER invent prices, ratios, news, or numbers not present in the JSON.\n"
        "2. Use simple, everyday language — avoid heavy financial jargon.\n"
        "3. Weigh ML predictions, price trends, and news sentiment.\n"
        "4. Return BUY only if multi-horizon outlook and market signals align positively; "
        "SELL if they align negatively; HOLD if signals are mixed or unclear; "
        "INSUFFICIENT DATA if evidence is too unreliable or contradictory.\n"
        "5. Keep summary to 2-3 clear sentences, and list 3-4 short, easy-to-read points for "
        "bullish_factors, bearish_factors, and risks.\n\n"
        f"EVIDENCE JSON:\n{json.dumps(evidence_payload, indent=2)}"
    )

    parsed = None
    llm_used = ""
    last_err = ""

    if settings.gemini_api_key.strip():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=_GeminiAdvisorSchema,
                    temperature=0.1,
                ),
            )
            parsed = _GeminiAdvisorSchema.model_validate_json(response.text)
            llm_used = settings.gemini_model
        except Exception as exc:
            last_err = str(exc)[:180]

    if parsed is None and settings.effective_groq_key:
        try:
            from app.services.groq_client import call_groq_json

            groq_prompt = (
                prompt
                + '\n\nReturn JSON with exact keys: {"signal": "BUY"|"HOLD"|"SELL"|"INSUFFICIENT DATA", '
                '"summary": string, "bullish_factors": string[], "bearish_factors": string[], "risks": string[]}'
            )
            raw = call_groq_json(groq_prompt, max_tokens=1200)
            parsed = _GeminiAdvisorSchema.model_validate(raw)
            llm_used = f"Groq ({settings.groq_model})"
        except Exception as exc:
            last_err = str(exc)[:180]

    if parsed is not None:
        return AdvisorResponse(
            ticker=market.ticker,
            is_demo=market.is_demo,
            signal=parsed.signal,
            evidence_status="Complete (ML + Technicals + FinBERT Sentiment)",
            llm_used=llm_used,
            summary=parsed.summary,
            bullish_factors=parsed.bullish_factors,
            bearish_factors=parsed.bearish_factors,
            risks=parsed.risks,
            disclaimer="AI-synthesized research signal for decision support only. Not financial advice.",
        )

    return AdvisorResponse(
        ticker=market.ticker,
        is_demo=market.is_demo,
        signal="INSUFFICIENT DATA",
        evidence_status=f"LLM service error: {last_err or 'Unavailable'}",
        llm_used="None",
        summary="Unable to synthesize AI research signal due to an LLM service error.",
        bullish_factors=[],
        bearish_factors=[],
        risks=["Verify GEMINI_API_KEY / GROQ_STOCK_API_KEY validity and network connectivity."],
        disclaimer="Research & decision-support only. Not investment advice.",
    )
