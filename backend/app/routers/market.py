from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import PredictionHistory
from app.schemas.api_schemas import (
    MarketIntelligenceResponse,
    PredictionHistoryItem,
    PredictionResponse,
)
from app.services.market_data import (
    build_technical_summary,
    fetch_market_dataframe,
    format_history_points,
)
from app.services.ml_predictor import run_ml_predictions
from app.services.sentiment import analyze_news_sentiment

router = APIRouter(prefix="/api", tags=["Market & Predictions"])

POPULAR_COMPANIES = [
    {"name": "Reliance Industries", "ticker": "RELIANCE.NS", "market": "NSE"},
    {"name": "Tata Motors", "ticker": "TATAMOTORS.NS", "market": "NSE"},
    {"name": "TCS", "ticker": "TCS.NS", "market": "NSE"},
    {"name": "Infosys", "ticker": "INFY.NS", "market": "NSE"},
    {"name": "HDFC Bank", "ticker": "HDFCBANK.NS", "market": "NSE"},
    {"name": "ICICI Bank", "ticker": "ICICIBANK.NS", "market": "NSE"},
    {"name": "Apple", "ticker": "AAPL", "market": "NASDAQ"},
    {"name": "NVIDIA", "ticker": "NVDA", "market": "NASDAQ"},
    {"name": "Microsoft", "ticker": "MSFT", "market": "NASDAQ"},
    {"name": "Google", "ticker": "GOOGL", "market": "NASDAQ"},
    {"name": "Amazon", "ticker": "AMZN", "market": "NASDAQ"},
    {"name": "Tesla", "ticker": "TSLA", "market": "NASDAQ"},
]


@router.get("/stocks/search")
def search_companies(q: str = Query(default="", max_length=60)):
    query = q.strip().lower()
    if not query:
        return POPULAR_COMPANIES
    matches = [
        c
        for c in POPULAR_COMPANIES
        if query in c["name"].lower() or query in c["ticker"].lower()
    ]
    return matches


@router.get("/market/{ticker}", response_model=MarketIntelligenceResponse)
def get_market_intelligence(
    ticker: str,
    demo: bool = Query(default=False, description="Use clearly labeled sample data for demo mode"),
):
    clean_ticker = ticker.strip().upper()
    if not clean_ticker or len(clean_ticker) > 15:
        raise HTTPException(status_code=400, detail="Invalid ticker symbol.")

    try:
        df, meta = fetch_market_dataframe(clean_ticker, demo=demo)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Market data provider error: {exc}")

    latest_close = float(df["Close"].iloc[-1])
    prev_close = float(df["Close"].iloc[-2]) if len(df) >= 2 else latest_close
    change = latest_close - prev_close
    change_pct = (change / prev_close * 100.0) if prev_close else 0.0

    last_idx = df.index[-1]
    last_updated = last_idx.strftime("%Y-%m-%d") if hasattr(last_idx, "strftime") else str(last_idx)[:10]

    technicals = build_technical_summary(df)
    sentiment = analyze_news_sentiment(clean_ticker, demo=demo)
    history = format_history_points(df, limit=120)

    overview = (
        f"{clean_ticker} closed at {latest_close:.2f} {meta['currency']} "
        f"({change_pct:+.2f}%). Technicals show {technicals.rsi_state} RSI "
        f"({technicals.rsi_14 if technicals.rsi_14 is not None else 'N/A'}) and "
        f"{technicals.macd_trend}. News sentiment: {sentiment.overall_label}."
    )

    return MarketIntelligenceResponse(
        ticker=clean_ticker,
        company_name=meta["company_name"],
        currency=meta["currency"],
        is_demo=demo,
        data_source=meta["data_source"],
        latest_price=round(latest_close, 2),
        previous_close=round(prev_close, 2),
        price_change=round(change, 2),
        price_change_pct=round(change_pct, 2),
        last_updated=last_updated,
        market_overview=overview,
        technicals=technicals,
        sentiment=sentiment,
        history=history,
    )


@router.get("/predict/{ticker}", response_model=PredictionResponse)
def get_stock_prediction(
    ticker: str,
    demo: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    clean_ticker = ticker.strip().upper()
    if not clean_ticker or len(clean_ticker) > 15:
        raise HTTPException(status_code=400, detail="Invalid ticker symbol.")

    try:
        result = run_ml_predictions(clean_ticker, demo=demo)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"ML prediction error: {exc}")

    # Persist prediction run to database
    h_map = {h.horizon_days: h for h in result.horizons}
    record = PredictionHistory(
        ticker=clean_ticker,
        is_demo=1 if demo else 0,
        current_price=result.current_price,
        pred_1d_return_pct=h_map.get(1).predicted_return_pct if 1 in h_map else None,
        pred_5d_return_pct=h_map.get(5).predicted_return_pct if 5 in h_map else None,
        pred_10d_return_pct=h_map.get(10).predicted_return_pct if 10 in h_map else None,
        prob_up_1d=h_map.get(1).prob_up if 1 in h_map else None,
        prob_up_5d=h_map.get(5).prob_up if 5 in h_map else None,
        prob_up_10d=h_map.get(10).prob_up if 10 in h_map else None,
    )
    db.add(record)
    db.commit()

    return result


@router.get("/history", response_model=List[PredictionHistoryItem])
def get_prediction_history(
    limit: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(PredictionHistory)
        .order_by(PredictionHistory.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        PredictionHistoryItem(
            id=r.id,
            ticker=r.ticker,
            is_demo=bool(r.is_demo),
            current_price=r.current_price,
            pred_1d_return_pct=r.pred_1d_return_pct,
            pred_5d_return_pct=r.pred_5d_return_pct,
            pred_10d_return_pct=r.pred_10d_return_pct,
            advisor_signal=r.advisor_signal,
            created_at=r.created_at.isoformat(),
        )
        for r in rows
    ]
