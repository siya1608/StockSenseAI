import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import init_db
from app.routers import advisor, auth, market, rag, watchlist

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="StockSense AI API",
    description="AI-Powered Stock Prediction, Indian & Global Market Intelligence, Explainable Advisor & RAG Assistant",
    version="1.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(watchlist.router)
app.include_router(market.router)
app.include_router(advisor.router)
app.include_router(rag.router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.app_name,
        "gemini_configured": bool(settings.gemini_api_key.strip()),
        "groq_configured": bool(settings.effective_groq_key),
        "indian_stock_api_configured": bool(settings.indian_stock_api_key.strip()),
        "database_backend": "postgresql" if settings.database_url.strip() else "sqlite",
        "finnhub_configured": bool(settings.finnhub_api_key.strip()),
        "cloud_mode": any(
            os.environ.get(k)
            for k in ("RENDER", "RENDER_SERVICE_ID", "RENDER_EXTERNAL_URL", "RENDER_INSTANCE_ID")
        ),
    }
