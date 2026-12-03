from cachetools import TTLCache

# Cache market quotes & history for 3 minutes (respects Infoway rate limits)
market_cache = TTLCache(maxsize=128, ttl=180)
# Cache ML predictions for 10 minutes
prediction_cache = TTLCache(maxsize=128, ttl=600)
# Cache FinBERT sentiment for 10 minutes
sentiment_cache = TTLCache(maxsize=128, ttl=600)
# Cache dashboard indices, gainers, losers, and active stocks for 60 seconds
dashboard_cache = TTLCache(maxsize=8, ttl=60)
# Cache Infoway Indian master symbol directory for 24 hours
infoway_symbols_cache = TTLCache(maxsize=4, ttl=86400)
# Cache Infoway market schedule for 1 hour
infoway_markets_cache = TTLCache(maxsize=4, ttl=3600)
