# StockSense AI — AI-Powered Stock Prediction & Research Platform

StockSense AI is an end-to-end financial research and decision-support platform featuring four core modules:
1. **Future Stock Prediction** — Chronological XGBoost Regressor & Classifier (1-day, 5-day, 10-day horizons) with out-of-sample walk-forward backtest metrics and uncertainty bands.
2. **Current Market Intelligence** — Live market data (`yfinance`), RSI(14), MACD(12,26,9), SMA(20/50), EMA(12/26), and **FinBERT** (`ProsusAI/finbert`) financial news sentiment analysis.
3. **AI Buy/Hold/Sell Advisor** — Structured **Gemini API** synthesis combining ML predictions, technicals, and FinBERT sentiment, with an `INSUFFICIENT DATA` guardrail when evidence is missing.
4. **RAG Financial Assistant** — PDF upload (10-K, quarterly reports), **PyPDF** extraction, **LangChain** chunking, **Sentence Transformers** (`all-MiniLM-L6-v2`) embeddings, **ChromaDB** vector store, and **Gemini API** grounded Q&A with page citations.

## Local Development

### 1. Backend (FastAPI)
```bash
cd backend
cp .env.example .env
# Add your GEMINI_API_KEY (and optional Supabase DATABASE_URL) to backend/.env
.venv/bin/uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + TypeScript + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Environment Variables
- `GEMINI_API_KEY` (required for AI Advisor & RAG answer generation)
- `DATABASE_URL` (Supabase / PostgreSQL connection string; defaults to local SQLite `./data/stocksense.db` if omitted)
- `FINNHUB_API_KEY` (optional additional news source; `yfinance` news works out of the box)
- `VITE_API_BASE_URL` (frontend production backend URL for Vercel)

## Deployment
- **Frontend**: Deploy `frontend/` to Vercel (`frontend/vercel.json` included).
- **Backend**: Deploy `backend/` to Render (`render.yaml` included).
