export interface PricePoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma_20: number | null;
  sma_50: number | null;
  ema_12: number | null;
  ema_26: number | null;
  rsi_14: number | null;
  macd: number | null;
  macd_signal: number | null;
  macd_hist: number | null;
}

export interface TechnicalSummary {
  rsi_14: number | null;
  rsi_state: string;
  macd: number | null;
  macd_signal: number | null;
  macd_trend: string;
  sma_20: number | null;
  sma_50: number | null;
  ema_12: number | null;
  ema_26: number | null;
  trend_summary: string;
}

export interface NewsItem {
  title: string;
  publisher: string;
  link: string;
  published_at: string | null;
  sentiment_label: "positive" | "negative" | "neutral" | "unavailable";
  sentiment_score: number | null;
}

export interface SentimentOverview {
  model_used: string;
  status: string;
  overall_label: "positive" | "negative" | "neutral" | "unavailable";
  average_score: number | null;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  articles: NewsItem[];
}

export interface MarketIntelligenceResponse {
  ticker: string;
  company_name: string;
  currency: string;
  is_demo: boolean;
  data_source: string;
  latest_price: number;
  previous_close: number;
  price_change: number;
  price_change_pct: number;
  last_updated: string;
  market_overview: string;
  technicals: TechnicalSummary;
  sentiment: SentimentOverview;
  history: PricePoint[];
}

export interface HorizonPrediction {
  horizon_days: number;
  predicted_return_pct: number;
  predicted_price: number;
  prob_up: number;
  prob_down: number;
  direction: "UP" | "DOWN";
  uncertainty_band_pct: number;
  backtest_directional_accuracy: number;
  backtest_mae_pct: number;
  backtest_rmse_pct: number;
  train_samples: number;
  test_samples: number;
}

export interface PredictionResponse {
  ticker: string;
  is_demo: boolean;
  data_source: string;
  current_price: number;
  model_type: string;
  feature_count: number;
  chronological_split_info: string;
  disclaimer: string;
  horizons: HorizonPrediction[];
}

export interface AdvisorResponse {
  ticker: string;
  is_demo: boolean;
  signal: "BUY" | "HOLD" | "SELL" | "INSUFFICIENT DATA";
  evidence_status: string;
  llm_used: string;
  summary: string;
  bullish_factors: string[];
  bearish_factors: string[];
  risks: string[];
  disclaimer: string;
}

export interface DocumentInfo {
  doc_id: string;
  filename: string;
  page_count: number;
  chunk_count: number;
  ticker_hint: string | null;
  uploaded_at: string;
}

export interface RagCitation {
  filename: string;
  page: number;
  excerpt: string;
  score: number | null;
}

export interface RagChatResponse {
  answer: string;
  answer_type: "DOCUMENT_BACKED" | "GENERAL_EXPLANATION" | "INSUFFICIENT_EVIDENCE";
  llm_used: string;
  citations: RagCitation[];
}

export interface PredictionHistoryItem {
  id: number;
  ticker: string;
  is_demo: boolean;
  current_price: number;
  pred_1d_return_pct: number | null;
  pred_5d_return_pct: number | null;
  pred_10d_return_pct: number | null;
  advisor_signal: string | null;
  created_at: string;
}

export interface HealthStatus {
  status: string;
  app: string;
  gemini_configured: boolean;
  database_backend: string;
  finnhub_configured: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CompanyOption {
  name: string;
  ticker: string;
  market: string;
}
