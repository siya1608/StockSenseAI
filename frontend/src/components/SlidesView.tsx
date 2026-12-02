import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileSearch,
  LineChart,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

interface SlidesViewProps {
  onBack: () => void;
  backLabel: string;
}

interface SlideData {
  tag: string;
  title: string;
  subtitle: string;
  bullets: string[];
  highlightLabel: string;
  highlightValue: string;
  icon: React.ReactNode;
}

const SLIDES: SlideData[] = [
  {
    tag: "[ 01 / 06 · overview ]",
    title: "STOCKSENSE AI",
    subtitle: "AI-Powered Stock Prediction & Equity Research Platform",
    bullets: [
      "Answers 5 core investor research questions: UP/DOWN outlook, multi-day horizon, current market state, BUY/HOLD/SELL signal, and explainable reasoning.",
      "Built strictly as a transparent research & decision-support platform — never a black-box trading bot.",
      "Combines genuine ML forecasting, technical indicators, FinBERT NLP, Gemini structured reasoning, and RAG over financial PDFs.",
    ],
    highlightLabel: "Core Architecture",
    highlightValue: "React + FastAPI + XGBoost + FinBERT + Gemini + ChromaDB",
    icon: <TrendingUp className="h-8 w-8 text-[#22FF66]" />,
  },
  {
    tag: "[ 02 / 06 · feature 1 ]",
    title: "FUTURE STOCK PREDICTION",
    subtitle: "Chronological XGBoost Multi-Horizon Forecasting",
    bullets: [
      "Trains XGBoost Regressor & Classifier on strictly backward-looking OHLCV and technical features (returns, volatility, RSI, MACD, moving-average ratios).",
      "Uses an 80/20 chronological walk-forward split with an h-bar purge gap — zero future-data leakage.",
      "Outputs 1-day, 5-day, and 10-day return estimates, UP/DOWN probabilities, ±RMSE uncertainty bands, and real out-of-sample backtest accuracy.",
    ],
    highlightLabel: "Horizons & Validation",
    highlightValue: "1D · 5D · 10D with Out-of-Sample MAE & Directional Accuracy",
    icon: <LineChart className="h-8 w-8 text-[#22FF66]" />,
  },
  {
    tag: "[ 03 / 06 · feature 2 ]",
    title: "MARKET INTELLIGENCE",
    subtitle: "Live Technicals & FinBERT News Sentiment",
    bullets: [
      "Retrieves genuine market prices and volume via Yahoo Finance (with an explicit, clearly labeled Demo Mode for offline exploration).",
      "Computes RSI (14), MACD (12, 26, 9), SMA (20/50), and EMA (12/26) with interactive Recharts overlays.",
      "Scores financial news headlines using ProsusAI/finbert to quantify positive, neutral, and negative market sentiment.",
    ],
    highlightLabel: "NLP Sentiment Engine",
    highlightValue: "ProsusAI/finbert + Technical Indicator Suite",
    icon: <Cpu className="h-8 w-8 text-[#22FF66]" />,
  },
  {
    tag: "[ 04 / 06 · feature 3 ]",
    title: "AI BUY / HOLD / SELL ADVISOR",
    subtitle: "Explainable Gemini Structured Output with Guardrails",
    bullets: [
      "Synthesizes XGBoost predictions, RSI/MACD/SMA/EMA technicals, and FinBERT sentiment into a structured research signal.",
      "Outputs Bullish Factors, Bearish Factors, and Important Risks grounded strictly in verified JSON evidence.",
      "Strict guardrail: if required evidence or API credentials are unavailable, returns INSUFFICIENT DATA instead of fabricating a signal.",
    ],
    highlightLabel: "Safety Guardrail",
    highlightValue: "BUY / HOLD / SELL / INSUFFICIENT DATA",
    icon: <ShieldCheck className="h-8 w-8 text-[#22FF66]" />,
  },
  {
    tag: "[ 05 / 06 · feature 4 ]",
    title: "RAG FINANCIAL ASSISTANT",
    subtitle: "Document-Grounded Q&A Over Annual & Quarterly PDFs",
    bullets: [
      "Extracts text page-by-page from uploaded 10-K, 10-Q, and earnings PDFs using PyPDF and LangChain text splitters.",
      "Embeds chunks with Sentence Transformers (all-MiniLM-L6-v2) and indexes them in ChromaDB.",
      "Gemini answers questions with exact filename + page citations, clearly badging DOCUMENT BACKED vs GENERAL EXPLANATION.",
    ],
    highlightLabel: "Vector Retrieval",
    highlightValue: "LangChain + ChromaDB + Page-Level Citations",
    icon: <FileSearch className="h-8 w-8 text-[#22FF66]" />,
  },
  {
    tag: "[ 06 / 06 · deployment ]",
    title: "FULL-STACK & DEPLOYMENT",
    subtitle: "Production-Ready Persistence, Caching & Cloud Targets",
    bullets: [
      "SQLAlchemy persistence for user accounts, prediction history, and uploaded document metadata (Supabase / PostgreSQL or local SQLite fallback).",
      "10-minute TTL caching for market data, ML inference, and news sentiment to keep responses fast.",
      "Ready for Vercel (frontend) and Render (FastAPI backend) with environment-variable secret management.",
    ],
    highlightLabel: "Cloud Stack",
    highlightValue: "Vercel (React) · Render (FastAPI) · Supabase (PostgreSQL)",
    icon: <Database className="h-8 w-8 text-[#22FF66]" />,
  },
];

export const SlidesView: React.FC<SlidesViewProps> = ({
  onBack,
  backLabel,
}) => {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const prev = () => setIndex((i) => Math.max(0, i - 1));
  const next = () => setIndex((i) => Math.min(SLIDES.length - 1, i + 1));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#050706] text-[#F4F7F5]">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1CE85C]/10 blur-[130px]" />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#050706]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="btn-cyber-ghost flex items-center gap-2 px-4 py-1.5 font-mono text-xs uppercase tracking-wider"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </button>

          <div className="font-mono text-xs text-[#22FF66]">
            SLIDE {index + 1} / {SLIDES.length}
          </div>
        </div>
      </header>

      {/* Main Slide Canvas */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
        <div className="glass-panel w-full p-8 sm:p-12">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <div className="font-mono text-xs italic text-[#22FF66]">
                {slide.tag}
              </div>
              <h1 className="mt-2 font-display text-3xl font-bold uppercase italic tracking-tight text-white sm:text-5xl">
                {slide.title}
              </h1>
              <p className="mt-2 font-mono text-sm text-[#9AA89F]">
                {slide.subtitle}
              </p>
            </div>
            <div className="hidden border border-[#1CE85C]/30 bg-[#1CE85C]/10 p-3 sm:block">
              {slide.icon}
            </div>
          </div>

          <ul className="mt-8 space-y-4">
            {slide.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3 text-base text-[#DCE6DF]">
                <span className="mt-1.5 h-2 w-2 shrink-0 bg-[#22FF66]" />
                <span className="leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#7D8C82]">
                {slide.highlightLabel}
              </div>
              <div className="mt-1 font-mono text-xs text-[#22FF66]">
                {slide.highlightValue}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={prev}
                disabled={index === 0}
                className="btn-cyber-ghost flex items-center gap-1.5 px-4 py-2 font-mono text-xs uppercase disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <button
                type="button"
                onClick={next}
                disabled={index === SLIDES.length - 1}
                className="btn-cyber flex items-center gap-1.5 px-5 py-2 font-mono text-xs uppercase disabled:opacity-30"
              >
                Next
                <ChevronRight className="h-4 w-4 text-[#22FF66]" />
              </button>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="mt-6 flex justify-center gap-2">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 transition-all ${
                  i === index
                    ? "w-8 bg-[#22FF66]"
                    : "w-3 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};
