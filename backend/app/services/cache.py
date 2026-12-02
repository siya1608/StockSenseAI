from cachetools import TTLCache

# Cache market data and ML predictions for 10 minutes per ticker
market_cache = TTLCache(maxsize=128, ttl=600)
prediction_cache = TTLCache(maxsize=128, ttl=600)
sentiment_cache = TTLCache(maxsize=128, ttl=600)
