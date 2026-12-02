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
    latest_price: float
    previous_close: float
    price_change: float
    price_change_pct: float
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
    uncertainty_band_pct: float
    backtest_directional_accuracy: float
    backtest_mae_pct: float
    backtest_rmse_pct: float
    train_samples: int
    test_samples: int


class PredictionResponse(BaseModel):
    ticker: str
    is_demo: bool = False
    data_source: str
    current_price: float
    model_type: str
    feature_count: int
    chronological_split_info: str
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
