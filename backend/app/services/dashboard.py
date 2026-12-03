import logging
from datetime import datetime, timezone
from typing import List, Optional
from zoneinfo import ZoneInfo

import yfinance as yf

from app.config import get_settings
from app.schemas.api_schemas import DashboardQuote, DashboardResponse, MarketStatusInfo
from app.services.cache import dashboard_cache
from app.services.indian_market import (
    fetch_infoway_kline_and_trade,
    get_indian_market_status,
)

logger = logging.getLogger("stocksense.dashboard")
IST = ZoneInfo("Asia/Kolkata")

NSE_BASKET = [
    ("RELIANCE.NS", "Reliance Industries"),
    ("TCS.NS", "Tata Consultancy Services"),
    ("INFY.NS", "Infosys"),
    ("HDFCBANK.NS", "HDFC Bank"),
    ("ICICIBANK.NS", "ICICI Bank"),
    ("TMPV.NS", "Tata Motors Passenger Vehicles"),
    ("SBIN.NS", "State Bank of India"),
    ("ITC.NS", "ITC Limited"),
    ("BHARTIARTL.NS", "Bharti Airtel"),
    ("LT.NS", "Larsen & Toubro"),
    ("AXISBANK.NS", "Axis Bank"),
    ("WIPRO.NS", "Wipro"),
]


def _quote_from_yf_series(
    ticker: str, name: str, hist_df, freshness: str
) -> Optional[DashboardQuote]:
    try:
        sub = hist_df.dropna(subset=["Close"])
        if len(sub) < 2:
            return None
        latest = float(sub["Close"].iloc[-1])
        prev = float(sub["Close"].iloc[-2])
        vol = int(sub["Volume"].iloc[-1]) if "Volume" in sub and sub["Volume"].iloc[-1] == sub["Volume"].iloc[-1] else 0
        chg = latest - prev
        chg_pct = (chg / prev * 100.0) if prev else 0.0
        return DashboardQuote(
            ticker=ticker,
            name=name,
            price=round(latest, 2),
            change=round(chg, 2),
            change_pct=round(chg_pct, 2),
            volume=vol,
            currency="INR",
            data_source="Yahoo Finance (Delayed/EOD)",
            data_freshness=freshness,  # type: ignore[arg-type]
        )
    except Exception:
        return None


def _demo_dashboard(mkt_status: dict) -> DashboardResponse:
    demo_stocks = [
        DashboardQuote(ticker="RELIANCE.NS", name="Reliance Industries", price=1345.20, change=18.40, change_pct=1.39, volume=18400000, data_source="Demo Mode", data_freshness="DEMO"),
        DashboardQuote(ticker="TCS.NS", name="TCS", price=2524.50, change=31.10, change_pct=1.25, volume=4200000, data_source="Demo Mode", data_freshness="DEMO"),
        DashboardQuote(ticker="ICICIBANK.NS", name="ICICI Bank", price=1651.00, change=14.20, change_pct=0.87, volume=9100000, data_source="Demo Mode", data_freshness="DEMO"),
        DashboardQuote(ticker="INFY.NS", name="Infosys", price=1142.80, change=-11.60, change_pct=-1.00, volume=7800000, data_source="Demo Mode", data_freshness="DEMO"),
        DashboardQuote(ticker="HDFCBANK.NS", name="HDFC Bank", price=854.30, change=-9.20, change_pct=-1.07, volume=15300000, data_source="Demo Mode", data_freshness="DEMO"),
        DashboardQuote(ticker="TMPV.NS", name="Tata Motors", price=258.40, change=-4.90, change_pct=-1.86, volume=11200000, data_source="Demo Mode", data_freshness="DEMO"),
    ]
    gainers = sorted(demo_stocks, key=lambda s: s.change_pct, reverse=True)[:4]
    losers = sorted(demo_stocks, key=lambda s: s.change_pct)[:4]
    active = sorted(demo_stocks, key=lambda s: s.volume, reverse=True)[:4]
    return DashboardResponse(
        sensex=DashboardQuote(ticker="^BSESN", name="BSE Sensex (Demo)", price=83420.15, change=312.40, change_pct=0.38, volume=0, data_source="Demo Mode", data_freshness="DEMO"),
        nifty50=DashboardQuote(ticker="^NSEI", name="NSE Nifty 50 (Demo)", price=25680.50, change=94.20, change_pct=0.37, volume=0, data_source="Demo Mode", data_freshness="DEMO"),
        market_status=MarketStatusInfo(**mkt_status),
        top_gainers=gainers,
        top_losers=losers,
        most_active=active,
        last_updated=datetime.now(IST).strftime("%Y-%m-%d %H:%M IST"),
        infoway_status="Demo Mode Active (simulated sample data)",
        data_freshness_note="Demo Mode is enabled. Switch to Live Data for real exchange prices.",
    )


def get_live_dashboard(demo: bool = False) -> DashboardResponse:
    cache_key = f"dash:demo={demo}"
    if cache_key in dashboard_cache:
        return dashboard_cache[cache_key]

    mkt_status = get_indian_market_status()
    if demo:
        res = _demo_dashboard(mkt_status)
        dashboard_cache[cache_key] = res
        return res

    settings = get_settings()
    yf_freshness = "DELAYED" if mkt_status["status"] == "OPEN" else "HISTORICAL"

    # Batch download Sensex, Nifty 50, and NSE basket in 1 single yfinance request
    all_symbols = ["^BSESN", "^NSEI"] + [s for s, _ in NSE_BASKET]
    quotes: List[DashboardQuote] = []
    sensex_q: Optional[DashboardQuote] = None
    nifty_q: Optional[DashboardQuote] = None

    try:
        batch_df = yf.download(
            tickers=all_symbols,
            period="7d",
            interval="1d",
            group_by="ticker",
            auto_adjust=True,
            progress=False,
            threads=True,
        )

        if "^BSESN" in batch_df:
            sensex_q = _quote_from_yf_series("^BSESN", "BSE Sensex", batch_df["^BSESN"], yf_freshness)
        if "^NSEI" in batch_df:
            nifty_q = _quote_from_yf_series("^NSEI", "NSE Nifty 50", batch_df["^NSEI"], yf_freshness)

        for sym, name in NSE_BASKET:
            if sym in batch_df:
                q = _quote_from_yf_series(sym, name, batch_df[sym], yf_freshness)
                if q:
                    quotes.append(q)
    except Exception as exc:
        logger.warning("Dashboard batch yfinance error: %s", exc)

    # Enrich RELIANCE.NS directly from Infoway India API if configured
    infoway_status = "Not configured (INDIAN_STOCK_API_KEY missing)"
    if settings.indian_stock_api_key.strip():
        inf_df, inf_meta, note = fetch_infoway_kline_and_trade("RELIANCE.NS", kline_num=65)
        if inf_df is not None and inf_meta is not None and len(inf_df) >= 2:
            latest = float(inf_df["Close"].iloc[-1])
            prev = float(inf_df["Close"].iloc[-2])
            vol = int(inf_df["Volume"].iloc[-1])
            chg = latest - prev
            chg_pct = (chg / prev * 100.0) if prev else 0.0
            rel_quote = DashboardQuote(
                ticker="RELIANCE.NS",
                name="Reliance Industries",
                price=round(latest, 2),
                change=round(chg, 2),
                change_pct=round(chg_pct, 2),
                volume=vol,
                currency="INR",
                data_source=inf_meta["data_source"],
                data_freshness=inf_meta["data_freshness"],  # type: ignore[arg-type]
            )
            quotes = [rel_quote if q.ticker == "RELIANCE.NS" else q for q in quotes]
            if not any(q.ticker == "RELIANCE.NS" for q in quotes):
                quotes.insert(0, rel_quote)
            infoway_status = (
                "Infoway Connected (RELIANCE.IN live/kline + 8,249 NSE/BSE symbols; "
                "other symbols use Yahoo Finance due to Infoway plan 514 permissions)"
            )
        else:
            infoway_status = f"Infoway fallback active ({note})"

    gainers = sorted([q for q in quotes if q.change_pct >= 0], key=lambda x: x.change_pct, reverse=True)[:4]
    if not gainers:
        gainers = sorted(quotes, key=lambda x: x.change_pct, reverse=True)[:4]

    losers = sorted([q for q in quotes if q.change_pct < 0], key=lambda x: x.change_pct)[:4]
    if not losers:
        losers = sorted(quotes, key=lambda x: x.change_pct)[:4]

    most_active = sorted(quotes, key=lambda x: x.volume, reverse=True)[:4]

    freshness_note = (
        "Infoway provides live/latest NSE feed for permitted symbols (RELIANCE.IN); "
        f"Sensex, Nifty 50 & broader NSE basket are {yf_freshness} via Yahoo Finance."
    )

    result = DashboardResponse(
        sensex=sensex_q,
        nifty50=nifty_q,
        market_status=MarketStatusInfo(**mkt_status),
        top_gainers=gainers,
        top_losers=losers,
        most_active=most_active,
        last_updated=datetime.now(IST).strftime("%Y-%m-%d %H:%M IST"),
        infoway_status=infoway_status,
        data_freshness_note=freshness_note,
    )
    dashboard_cache[cache_key] = result
    return result
