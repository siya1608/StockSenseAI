from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "StockSense AI"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    groq_stock_api_key: str = ""
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    database_url: str = ""
    finnhub_api_key: str = ""
    indian_stock_api_key: str = ""
    infoway_base_url: str = "https://data.infoway.io"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    chroma_persist_dir: str = "./data/chroma_db"
    upload_dir: str = "./data/uploads"
    finbert_model: str = "ProsusAI/finbert"
    embedding_model: str = "all-MiniLM-L6-v2"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def effective_groq_key(self) -> str:
        return (self.groq_stock_api_key or self.groq_api_key).strip()

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def effective_database_url(self) -> str:
        if self.database_url.strip():
            url = self.database_url.strip()
            # Handle postgres:// prefix used by some platforms
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql://", 1)
            return url
        return "sqlite:///./data/stocksense.db"


@lru_cache
def get_settings() -> Settings:
    return Settings()
