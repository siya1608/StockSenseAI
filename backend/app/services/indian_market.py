import logging
import threading
import time
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from zoneinfo import ZoneInfo

import httpx
import pandas as pd

from app.config import get_settings
from app.services.cache import infoway_markets_cache, infoway_symbols_cache

logger = logging.getLogger("stocksense.infoway")

IST = ZoneInfo("Asia/Kolkata")
_rate_lock = threading.Lock()
_last_call_ts = 0.0
_MIN_CALL_INTERVAL = 1.15  # Respect Infoway per-second rate limits


def _headers() -> Dict[str, str]:
    settings = get_settings()
    return {
        "apiKey": settings.indian_stock_api_key.strip(),
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "StockSenseAI/1.0",
    }


def _rate_limited_request(
    method: str, path: str, json_body: Optional[dict] = None, timeout: float = 12.0
) -> Optional[dict]:
    settings = get_settings()
    if not settings.indian_stock_api_key.strip():
        return None

    url = f"{settings.infoway_base_url.rstrip('/')}{path}"
    with _rate_lock:
        global _last_call_ts
        elapsed = time.monotonic() - _last_call_ts
        if elapsed < _MIN_CALL_INTERVAL:
            time.sleep(_MIN_CALL_INTERVAL - elapsed)
        _last_call_ts = time.monotonic()

        try:
            with httpx.Client(timeout=timeout) as client:
                if method == "POST":
                    resp = client.post(url, headers=_headers(), json=json_body)
                else:
                    resp = client.get(url, headers=_headers())
        except Exception as exc:
            logger.warning("Infoway request error (%s): %s", path, exc)
            return {"ret": -1, "msg": f"Network error: {exc}", "data": None}

    if resp.status_code == 429:
        logger.warning("Infoway rate limit (429) hit on %s", path)
        return {"ret": 429, "msg": "Rate limit exceeded (429)", "data": None}
    if resp.status_code >= 400:
        logger.warning("Infoway HTTP %s on %s: %s", resp.status_code, path, resp.text[:200])
        return {"ret": resp.status_code, "msg": f"HTTP {resp.status_code}", "data": None}

    try:
        return resp.json()
    except Exception as exc:
        logger.warning("Infoway invalid JSON on %s: %s", path, exc)
        return {"ret": -1, "msg": "Invalid JSON response", "data": None}


def to_infoway_indian_code(ticker: str) -> str:
    clean = ticker.strip().upper()
    if clean.endswith(".NS") or clean.endswith(".BO"):
        return clean[:-3] + ".IN"
    if clean.endswith(".IN"):
        return clean
    return f"{clean}.IN"


def to_yfinance_indian_code(ticker: str) -> str:
    clean = ticker.strip().upper()
    if clean == "TATAMOTORS.NS":
        return "TMPV.NS"
    if clean.endswith(".IN"):
        return clean[:-3] + ".NS"
    return clean


def get_indian_market_status() -> dict:
    """Determine NSE/BSE market Open/Closed status in IST using Infoway schedule."""
    now_ist = datetime.now(IST)
    ist_str = now_ist.strftime("%Y-%m-%d %H:%M IST")
    schedule_source = "IST Exchange Schedule"
    begin_str, end_str = "09:15:00", "15:30:00"

    if "in_schedule" in infoway_markets_cache:
        cached = infoway_markets_cache["in_schedule"]
        begin_str, end_str, schedule_source = cached
    else:
        res = _rate_limited_request("GET", "/common/basic/markets")
        if res and res.get("ret") == 200 and isinstance(res.get("data"), list):
            for m in res["data"]:
                if m.get("market") == "IN":
                    scheds = m.get("trade_schedules") or []
                    if scheds:
                        begin_str = scheds[0].get("begin_time", begin_str)
                        end_str = scheds[0].get("end_time", end_str)
                        schedule_source = "Infoway Market Schedule"
                    break
        infoway_markets_cache["in_schedule"] = (begin_str, end_str, schedule_source)

    is_weekday = now_ist.weekday() < 5
    b_h, b_m, *_ = [int(x) for x in begin_str.split(":")]
    e_h, e_m, *_ = [int(x) for x in end_str.split(":")]
    now_minutes = now_ist.hour * 60 + now_ist.minute
    open_minutes = b_h * 60 + b_m
    close_minutes = e_h * 60 + e_m

    status = "OPEN" if (is_weekday and open_minutes <= now_minutes <= close_minutes) else "CLOSED"
    return {
        "status": status,
        "exchange": "NSE / BSE",
        "hours": f"{begin_str[:5]} - {end_str[:5]} IST",
        "ist_time": ist_str,
        "source": schedule_source,
    }


def get_infoway_indian_symbols() -> List[dict]:
    """Fetch and cache the full NSE/BSE master symbol list from Infoway."""
    if "stock_in" in infoway_symbols_cache:
        return infoway_symbols_cache["stock_in"]

    res = _rate_limited_request("GET", "/common/basic/symbols?type=STOCK_IN", timeout=20.0)
    if not res or res.get("ret") != 200 or not isinstance(res.get("data"), list):
        return []

    by_symbol: Dict[str, dict] = {}
    for row in res["data"]:
        sym = str(row.get("symbol", "")).upper()
        if not sym:
            continue
        ex = str(row.get("exchange", "NSE")).upper()
        name = str(row.get("name_en") or row.get("name_local") or sym).strip()
        yf_suffix = ".BO" if ex == "BSE" else ".NS"
        yf_ticker = (sym[:-3] + yf_suffix) if sym.endswith(".IN") else sym

        # Prefer NSE entry when both NSE and BSE exist for a symbol
        if sym not in by_symbol or ex == "NSE":
            by_symbol[sym] = {
                "name": name,
                "ticker": yf_ticker,
                "infoway_symbol": sym,
                "market": ex,
            }

    catalog = list(by_symbol.values())
    infoway_symbols_cache["stock_in"] = catalog
    return catalog


def fetch_infoway_kline_and_trade(
    ticker: str, kline_num: int = 500
) -> Tuple[Optional[pd.DataFrame], Optional[dict], str]:
    """
    Attempt to fetch historical daily OHLCV bars + latest trade from Infoway India API.
    Returns (DataFrame or None, metadata or None, status_note).
    """
    settings = get_settings()
    if not settings.indian_stock_api_key.strip():
        return None, None, "INDIAN_STOCK_API_KEY not configured"

    code = to_infoway_indian_code(ticker)
    res = _rate_limited_request(
        "POST",
        "/india/v2/batch_kline",
        json_body={"klineType": 8, "klineNum": kline_num, "codes": code},
        timeout=15.0,
    )
    if not res:
        return None, None, "Infoway request did not return a response"

    ret = res.get("ret")
    msg = str(res.get("msg") or "")
    if ret != 200 or not res.get("data"):
        return None, None, f"Infoway {code}: {msg} (code {ret})"

    entry = res["data"][0]
    bars = entry.get("respList") or []
    if len(bars) < 60:
        return None, None, f"Infoway {code}: insufficient bars ({len(bars)})"

    records = []
    for b in bars:
        ts = int(b["t"])
        dt = datetime.fromtimestamp(ts, tz=IST).date()
        records.append(
            {
                "Date": pd.Timestamp(dt),
                "Open": float(b["o"]),
                "High": float(b["h"]),
                "Low": float(b["l"]),
                "Close": float(b["c"]),
                "Volume": int(float(b["v"])),
            }
        )

    df = pd.DataFrame(records).drop_duplicates(subset=["Date"]).sort_values("Date").set_index("Date")
    exchange = str(entry.get("ex") or "NSE")

    # Fetch real-time latest trade tick if market is open or to check freshness
    mkt_status = get_indian_market_status()
    freshness = "LIVE" if mkt_status["status"] == "OPEN" else "HISTORICAL"
    trade_res = _rate_limited_request("GET", f"/india/batch_trade/{code}")
    if trade_res and trade_res.get("ret") == 200 and trade_res.get("data"):
        tick = trade_res["data"][0]
        live_price = float(tick.get("p", df["Close"].iloc[-1]))
        tick_ts_ms = int(tick.get("t", 0))
        if tick_ts_ms > 0:
            tick_date = datetime.fromtimestamp(tick_ts_ms / 1000.0, tz=IST).date()
            if tick_date == datetime.now(IST).date() and mkt_status["status"] == "OPEN":
                freshness = "LIVE"
            # Update latest bar close if trade is from the latest or newer date
            if pd.Timestamp(tick_date) >= df.index[-1]:
                df.iloc[-1, df.columns.get_loc("Close")] = live_price

    # Resolve friendly company name without triggering a 2MB symbol-list download
    company_name = "Reliance Industries Limited" if code == "RELIANCE.IN" else code[:-3]
    if "stock_in" in infoway_symbols_cache:
        for item in infoway_symbols_cache["stock_in"]:
            if item["infoway_symbol"] == code:
                company_name = item["name"]
                break

    meta = {
        "company_name": company_name,
        "currency": "INR",
        "data_source": f"Infoway India API ({exchange})",
        "data_freshness": freshness,
        "provider_note": f"Infoway API connected ({code}, {len(df)} daily bars).",
    }
    return df, meta, "ok"
