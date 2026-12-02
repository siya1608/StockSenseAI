from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import PredictionHistory
from app.routers.market import get_market_intelligence
from app.schemas.api_schemas import AdvisorResponse
from app.services.advisor import generate_advisor_signal
from app.services.ml_predictor import run_ml_predictions

router = APIRouter(prefix="/api", tags=["AI Advisor"])


@router.get("/advisor/{ticker}", response_model=AdvisorResponse)
def get_ai_advisor(
    ticker: str,
    demo: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    clean_ticker = ticker.strip().upper()
    if not clean_ticker or len(clean_ticker) > 15:
        raise HTTPException(status_code=400, detail="Invalid ticker symbol.")

    market = get_market_intelligence(clean_ticker, demo=demo)
    try:
        prediction = run_ml_predictions(clean_ticker, demo=demo)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    advice = generate_advisor_signal(market=market, prediction=prediction)

    # Update latest history row for this ticker with the advisor signal
    latest_row = (
        db.query(PredictionHistory)
        .filter(PredictionHistory.ticker == clean_ticker)
        .order_by(PredictionHistory.created_at.desc())
        .first()
    )
    if latest_row and latest_row.advisor_signal is None:
        latest_row.advisor_signal = advice.signal
        db.commit()

    return advice
