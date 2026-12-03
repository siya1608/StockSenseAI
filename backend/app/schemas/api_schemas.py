from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class PricePoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int
    sma_20: Optional[float] = None
    sma_50: Optional[float] = None
    ema_12: Optional[float] = None
    ema_26: Optional[float] = None
    bb_upper: Optional[float] = None
    bb_lower: Optional[float] = None
    rsi_14: Optional[float] = None
    macd: Optional[float] = None
    macd_signal: Optional[float] = None
    macd_hist: Optional[float] = None


class TechnicalSummary(BaseModel):
    rsi_14: Optional[float] = None
    rsi_state: str
    macd: Optional[float] = None
    macd_signal: Optional[float] = None
    macd_trend: str
    sma_20: Optional[float] = None
    sma_50: Optional[float] = None
    ema_12: Optional[float] = None
    ema_26: Optional[float] = None
    bb_upper: Optional[float] = None
    bb_lower: Optional[float] = None
    volatility_20d_pct: Optional[float] = None
    volume_ratio_20: Optional[float] = None
    volume_trend: str = "Normal"
    trend_summary: str


class NewsItem(BaseModel):
    title: str
    publisher: str
    link: str
    published_at: Optional[str] = None
    sentiment_label: Literal["positive", "negative", "neutral", "unavailable"] = "unavailable"
    sentiment_score: Optional[float] = None


class SentimentOverview(BaseModel):
    model_used: str
    status: str
    overall_label: Literal["positive", "negative", "neutral", "unavailable"]
    average_score: Optional[float] = None
    positive_count: int = 0
    negative_count: int = 0
    neutral_count: int = 0
    articles: List[NewsItem] = Field(default_factory=list)


class MarketIntelligenceResponse(BaseModel):
    ticker: str
    company_name: str
    currency: str = "USD"
    is_demo: bool = False
    data_source: str
    data_freshness: Literal["LIVE", "DELAYED", "HISTORICAL", "DEMO"] = "HISTORICAL"
    provider_note: Optional[str] = None
    latest_price: float
    open_price: float
    high_price: float
    low_price: float
    previous_close: float
    price_change: float
    price_change_pct: float
    volume: int
    last_updated: str
    market_overview: str
    technicals: TechnicalSummary
    sentiment: SentimentOverview
    history: List[PricePoint]


class HorizonPrediction(BaseModel):
    horizon_days: int
    predicted_return_pct: float
    predicted_price: float
    prob_up: float
    prob_down: float
    direction: Literal["UP", "DOWN"]
    is_calibrated: bool = False
    calibration_note: str = ""
    brier_score: Optional[float] = None
    uncertainty_band_pct: float
    backtest_directional_accuracy: float
    backtest_mae_pct: float
    backtest_rmse_pct: float
    train_samples: int
    test_samples: int


class HistoricalFacts(BaseModel):
    last_5d_return_pct: Optional[float] = None
    last_20d_return_pct: Optional[float] = None
    volatility_20d_pct: Optional[float] = None
    volume_vs_avg: Optional[float] = None
    rsi_14: Optional[float] = None


class PredictionResponse(BaseModel):
    ticker: str
    is_demo: bool = False
    data_source: str
    data_freshness: Literal["LIVE", "DELAYED", "HISTORICAL", "DEMO"] = "HISTORICAL"
    current_price: float
    model_type: str
    feature_count: int
    chronological_split_info: str
    historical_facts: HistoricalFacts
    key_factors: List[str] = Field(default_factory=list)
    disclaimer: str
    horizons: List[HorizonPrediction]


class AdvisorResponse(BaseModel):
    ticker: str
    is_demo: bool = False
    signal: Literal["BUY", "HOLD", "SELL", "INSUFFICIENT DATA"]
    evidence_status: str
    llm_used: str
    summary: str
    bullish_factors: List[str] = Field(default_factory=list)
    bearish_factors: List[str] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    disclaimer: str


class DocumentInfo(BaseModel):
    doc_id: str
    filename: str
    page_count: int
    chunk_count: int
    ticker_hint: Optional[str] = None
    uploaded_at: str


class RagCitation(BaseModel):
    filename: str
    page: int
    excerpt: str
    score: Optional[float] = None


class RagChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=2000)
    ticker_filter: Optional[str] = None


class RagChatResponse(BaseModel):
    answer: str
    answer_type: Literal["DOCUMENT_BACKED", "GENERAL_EXPLANATION", "INSUFFICIENT_EVIDENCE"]
    llm_used: str
    citations: List[RagCitation] = Field(default_factory=list)


class PredictionHistoryItem(BaseModel):
    id: int
    ticker: str
    is_demo: bool
    current_price: float
    pred_1d_return_pct: Optional[float] = None
    pred_5d_return_pct: Optional[float] = None
    pred_10d_return_pct: Optional[float] = None
    advisor_signal: Optional[str] = None
    created_at: str


class DashboardQuote(BaseModel):
    ticker: str
    name: str
    price: float
    change: float
    change_pct: float
    volume: int
    currency: str = "INR"
    data_source: str
    data_freshness: Literal["LIVE", "DELAYED", "HISTORICAL", "DEMO"] = "DELAYED"


class MarketStatusInfo(BaseModel):
    status: Literal["OPEN", "CLOSED"]
    exchange: str = "NSE / BSE"
    hours: str = "09:15 - 15:30 IST"
    ist_time: str
    source: str


class DashboardResponse(BaseModel):
    sensex: Optional[DashboardQuote] = None
    nifty50: Optional[DashboardQuote] = None
    market_status: MarketStatusInfo
    top_gainers: List[DashboardQuote] = Field(default_factory=list)
    top_losers: List[DashboardQuote] = Field(default_factory=list)
    most_active: List[DashboardQuote] = Field(default_factory=list)
    last_updated: str
    infoway_status: str
    data_freshness_note: str
