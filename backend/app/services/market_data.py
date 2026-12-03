from datetime import datetime, timezone
from typing import Tuple
import numpy as np
import pandas as pd
import yfinance as yf

from app.config import get_settings
from app.schemas.api_schemas import PricePoint, TechnicalSummary
from app.services.cache import market_cache
from app.services.indian_market import (
    fetch_infoway_kline_and_trade,
    get_indian_market_status,
    to_yfinance_indian_code,
)


def _compute_technical_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """Compute SMA, EMA, Bollinger Bands, RSI(14), MACD(12,26,9), Volatility, and Volume Ratio."""
    out = df.copy()
    close = out["Close"].astype(float)
    volume = out["Volume"].astype(float).replace(0.0, np.nan)

    out["SMA_20"] = close.rolling(window=20, min_periods=20).mean()
    out["SMA_50"] = close.rolling(window=50, min_periods=50).mean()
    out["EMA_12"] = close.ewm(span=12, adjust=False).mean()
    out["EMA_26"] = close.ewm(span=26, adjust=False).mean()

    # Bollinger Bands (20, 2)
    bb_std = close.rolling(window=20, min_periods=20).std()
    out["BB_Upper"] = out["SMA_20"] + (2.0 * bb_std)
    out["BB_Lower"] = out["SMA_20"] - (2.0 * bb_std)

    # 20-day annualized volatility (%)
    daily_ret = close.pct_change(1)
    out["Volatility_20"] = daily_ret.rolling(window=20, min_periods=20).std() * np.sqrt(252) * 100.0

    # Volume vs 20-day average
    vol_sma20 = volume.rolling(window=20, min_periods=10).mean()
    out["Volume_Ratio_20"] = volume / vol_sma20

    # RSI (14) using Wilder's smoothing
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = -delta.clip(upper=0.0)
    avg_gain = gain.ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1 / 14, min_periods=14, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0.0, np.nan)
    out["RSI_14"] = 100.0 - (100.0 / (1.0 + rs))
    out.loc[avg_loss == 0.0, "RSI_14"] = 100.0

    # MACD (12, 26, 9)
    out["MACD"] = out["EMA_12"] - out["EMA_26"]
    out["MACD_Signal"] = out["MACD"].ewm(span=9, adjust=False).mean()
    out["MACD_Hist"] = out["MACD"] - out["MACD_Signal"]

    return out


def _generate_demo_ohlcv(ticker: str, days: int = 500) -> Tuple[pd.DataFrame, dict]:
    """Generate deterministic sample OHLCV data ONLY when Demo Mode is explicitly enabled."""
    seed = sum(ord(c) for c in ticker.upper())
    rng = np.random.default_rng(seed)

    end_date = datetime.now(timezone.utc).date()
    dates = pd.bdate_range(end=end_date, periods=days)
    base_price = 80.0 + (seed % 220)
    returns = rng.normal(loc=0.0004, scale=0.016, size=days)
    closes = base_price * np.exp(np.cumsum(returns))

    highs = closes * (1.0 + rng.uniform(0.002, 0.02, size=days))
    lows = closes * (1.0 - rng.uniform(0.002, 0.02, size=days))
    opens = closes * (1.0 + rng.uniform(-0.01, 0.01, size=days))
    volumes = rng.integers(1_500_000, 18_000_000, size=days)

    is_indian = ticker.upper().endswith((".NS", ".BO", ".IN"))
    df = pd.DataFrame(
        {
            "Open": opens,
            "High": np.maximum.reduce([opens, closes, highs]),
            "Low": np.minimum.reduce([opens, closes, lows]),
            "Close": closes,
            "Volume": volumes,
        },
        index=dates,
    )
    meta = {
        "company_name": f"{ticker.upper()} (Demo Simulation)",
        "currency": "INR" if is_indian else "USD",
        "data_source": "Simulated Sample Data (Demo Mode)",
        "data_freshness": "DEMO",
        "provider_note": "Simulated data for offline demonstration only.",
    }
    return df, meta


def _is_indian_ticker(ticker: str) -> bool:
    u = ticker.upper()
    return u.endswith((".NS", ".BO", ".IN")) or u in {"^BSESN", "^NSEI"}


def fetch_market_dataframe(ticker: str, demo: bool = False) -> Tuple[pd.DataFrame, dict]:
    """Fetch 2y daily OHLCV data (Infoway India API first for Indian stocks, then yfinance) and compute indicators."""
    clean_ticker = ticker.strip().upper()
    if clean_ticker == "TATAMOTORS.NS":
        clean_ticker = "TMPV.NS"

    cache_key = f"{clean_ticker}:demo={demo}"
    if cache_key in market_cache:
        return market_cache[cache_key]

    if demo:
        raw_df, meta = _generate_demo_ohlcv(clean_ticker)
    else:
        settings = get_settings()
        infoway_note = None

        # Try Infoway India API for Indian equities when key is configured
        if clean_ticker.endswith((".NS", ".BO", ".IN")) and settings.indian_stock_api_key.strip():
            inf_df, inf_meta, note = fetch_infoway_kline_and_trade(clean_ticker, kline_num=500)
            if inf_df is not None and inf_meta is not None:
                enriched_df = _compute_technical_indicators(inf_df)
                market_cache[cache_key] = (enriched_df, inf_meta)
                return enriched_df, inf_meta
            infoway_note = note

        yf_symbol = to_yfinance_indian_code(clean_ticker)
        tkr = yf.Ticker(yf_symbol)
        raw_df = tkr.history(period="2y", interval="1d", auto_adjust=True)
        if raw_df is None or raw_df.empty or len(raw_df) < 60:
            raise ValueError(
                f"Insufficient or unavailable market data for '{clean_ticker}'. "
                "Verify the ticker symbol or enable Demo Data."
            )
        raw_df = raw_df[["Open", "High", "Low", "Close", "Volume"]].dropna()
        if len(raw_df) < 60:
            raise ValueError(f"Insufficient historical bars for '{clean_ticker}'.")

        company_name = clean_ticker
        currency = "INR" if _is_indian_ticker(clean_ticker) else "USD"
        try:
            info = tkr.fast_info
            currency = getattr(info, "currency", None) or currency
        except Exception:
            pass
        try:
            full_info = tkr.info
            company_name = full_info.get("shortName") or full_info.get("longName") or clean_ticker
        except Exception:
            pass

        in_status = get_indian_market_status() if _is_indian_ticker(clean_ticker) else None
        freshness = "DELAYED" if (in_status and in_status["status"] == "OPEN") else "HISTORICAL"

        meta = {
            "company_name": company_name,
            "currency": currency,
            "data_source": "Yahoo Finance (Delayed/EOD)",
            "data_freshness": freshness,
            "provider_note": infoway_note or "Retrieved from Yahoo Finance.",
        }

    enriched_df = _compute_technical_indicators(raw_df)
    market_cache[cache_key] = (enriched_df, meta)
    return enriched_df, meta


def _safe_float(val) -> float | None:
    if val is None or pd.isna(val) or np.isinf(val):
        return None
    return round(float(val), 4)


def build_technical_summary(df: pd.DataFrame) -> TechnicalSummary:
    latest = df.iloc[-1]
    rsi = _safe_float(latest.get("RSI_14"))
    macd = _safe_float(latest.get("MACD"))
    macd_sig = _safe_float(latest.get("MACD_Signal"))
    sma20 = _safe_float(latest.get("SMA_20"))
    sma50 = _safe_float(latest.get("SMA_50"))
    ema12 = _safe_float(latest.get("EMA_12"))
    ema26 = _safe_float(latest.get("EMA_26"))
    bb_upper = _safe_float(latest.get("BB_Upper"))
    bb_lower = _safe_float(latest.get("BB_Lower"))
    vol_20 = _safe_float(latest.get("Volatility_20"))
    vol_ratio = _safe_float(latest.get("Volume_Ratio_20"))
    close = float(latest["Close"])

    if rsi is None:
        rsi_state = "Unavailable"
    elif rsi >= 70:
        rsi_state = "Overbought (>=70)"
    elif rsi <= 30:
        rsi_state = "Oversold (<=30)"
    elif rsi >= 55:
        rsi_state = "Bullish Momentum"
    elif rsi <= 45:
        rsi_state = "Bearish Momentum"
    else:
        rsi_state = "Neutral"

    if macd is None or macd_sig is None:
        macd_trend = "Unavailable"
    elif macd > macd_sig:
        macd_trend = "Bullish Crossover (MACD > Signal)"
    else:
        macd_trend = "Bearish Crossover (MACD < Signal)"

    if vol_ratio is None:
        volume_trend = "Normal"
    elif vol_ratio >= 1.4:
        volume_trend = f"High Volume ({vol_ratio:.1f}x 20D avg)"
    elif vol_ratio <= 0.7:
        volume_trend = f"Low Volume ({vol_ratio:.1f}x 20D avg)"
    else:
        volume_trend = f"Normal ({vol_ratio:.1f}x 20D avg)"

    trend_parts = []
    if sma20 is not None and sma50 is not None:
        if close > sma20 > sma50:
            trend_parts.append("Price above SMA20 & SMA50 (Uptrend)")
        elif close < sma20 < sma50:
            trend_parts.append("Price below SMA20 & SMA50 (Downtrend)")
        else:
            trend_parts.append("Mixed moving-average alignment")
    if ema12 is not None and ema26 is not None:
        trend_parts.append("EMA12 > EMA26" if ema12 > ema26 else "EMA12 < EMA26")

    return TechnicalSummary(
        rsi_14=rsi,
        rsi_state=rsi_state,
        macd=macd,
        macd_signal=macd_sig,
        macd_trend=macd_trend,
        sma_20=sma20,
        sma_50=sma50,
        ema_12=ema12,
        ema_26=ema26,
        bb_upper=bb_upper,
        bb_lower=bb_lower,
        volatility_20d_pct=round(vol_20, 2) if vol_20 is not None else None,
        volume_ratio_20=round(vol_ratio, 2) if vol_ratio is not None else None,
        volume_trend=volume_trend,
        trend_summary=" | ".join(trend_parts) if trend_parts else "Insufficient bars for trend",
    )


def format_history_points(df: pd.DataFrame, limit: int = 252) -> list[PricePoint]:
    tail_df = df.tail(limit)
    points: list[PricePoint] = []
    for idx, row in tail_df.iterrows():
        date_str = idx.strftime("%Y-%m-%d") if hasattr(idx, "strftime") else str(idx)[:10]
        points.append(
            PricePoint(
                date=date_str,
                open=round(float(row["Open"]), 2),
                high=round(float(row["High"]), 2),
                low=round(float(row["Low"]), 2),
                close=round(float(row["Close"]), 2),
                volume=int(row["Volume"]),
                sma_20=_safe_float(row.get("SMA_20")),
                sma_50=_safe_float(row.get("SMA_50")),
                ema_12=_safe_float(row.get("EMA_12")),
                ema_26=_safe_float(row.get("EMA_26")),
                bb_upper=_safe_float(row.get("BB_Upper")),
                bb_lower=_safe_float(row.get("BB_Lower")),
                rsi_14=_safe_float(row.get("RSI_14")),
                macd=_safe_float(row.get("MACD")),
                macd_signal=_safe_float(row.get("MACD_Signal")),
                macd_hist=_safe_float(row.get("MACD_Hist")),
            )
        )
    return points
