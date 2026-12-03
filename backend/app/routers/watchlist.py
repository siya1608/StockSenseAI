from typing import List
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import UserSession, WatchlistItem

router = APIRouter(prefix="/api/watchlist", tags=["Watchlist"])


class WatchlistPayload(BaseModel):
    ticker: str = Field(..., min_length=1, max_length=32)
    name: str = Field(..., min_length=1, max_length=120)
    market: str = Field(default="India", max_length=24)


class WatchlistOut(BaseModel):
    ticker: str
    name: str
    market: str


DEFAULT_WATCHLIST = [
    {"ticker": "RELIANCE.NS", "name": "Reliance Industries", "market": "NSE"},
    {"ticker": "TCS.NS", "name": "Tata Consultancy Services", "market": "NSE"},
    {"ticker": "HDFCBANK.NS", "name": "HDFC Bank", "market": "NSE"},
    {"ticker": "AAPL", "name": "Apple Inc.", "market": "US"},
]


def _require_user_id(authorization: str | None, db: Session) -> int:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required.")
    token = authorization.split(" ", 1)[1].strip()
    sess = db.query(UserSession).filter(UserSession.token == token).first()
    if not sess:
        raise HTTPException(status_code=401, detail="Invalid or expired session.")
    return sess.user_id


@router.get("", response_model=List[WatchlistOut])
def get_watchlist(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    user_id = _require_user_id(authorization, db)
    rows = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == user_id)
        .order_by(WatchlistItem.created_at.desc())
        .all()
    )
    if not rows:
        # Seed sensible starter watchlist for new users once
        for item in DEFAULT_WATCHLIST:
            db.add(
                WatchlistItem(
                    user_id=user_id,
                    ticker=item["ticker"],
                    name=item["name"],
                    market=item["market"],
                )
            )
        db.commit()
        rows = (
            db.query(WatchlistItem)
            .filter(WatchlistItem.user_id == user_id)
            .order_by(WatchlistItem.created_at.desc())
            .all()
        )
    return [WatchlistOut(ticker=r.ticker, name=r.name, market=r.market) for r in rows]


@router.post("", response_model=WatchlistOut)
def add_to_watchlist(
    payload: WatchlistPayload,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    user_id = _require_user_id(authorization, db)
    clean_ticker = payload.ticker.strip().upper()
    existing = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == user_id, WatchlistItem.ticker == clean_ticker)
        .first()
    )
    if existing:
        return WatchlistOut(ticker=existing.ticker, name=existing.name, market=existing.market)

    row = WatchlistItem(
        user_id=user_id,
        ticker=clean_ticker,
        name=payload.name.strip(),
        market=payload.market.strip(),
    )
    db.add(row)
    db.commit()
    return WatchlistOut(ticker=row.ticker, name=row.name, market=row.market)


@router.delete("/{ticker}")
def remove_from_watchlist(
    ticker: str,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    user_id = _require_user_id(authorization, db)
    clean_ticker = ticker.strip().upper()
    deleted = (
        db.query(WatchlistItem)
        .filter(WatchlistItem.user_id == user_id, WatchlistItem.ticker == clean_ticker)
        .delete()
    )
    db.commit()
    return {"status": "removed" if deleted else "not_found", "ticker": clean_ticker}
