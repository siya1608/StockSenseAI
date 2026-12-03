import json
import re
import httpx
from app.config import get_settings


def call_groq_json(prompt: str, max_tokens: int = 1200) -> dict:
    """Call Groq OpenAI-compatible chat completions API and parse JSON response."""
    settings = get_settings()
    key = settings.effective_groq_key
    if not key:
        raise ValueError("GROQ_STOCK_API_KEY is not configured.")

    resp = httpx.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        json={
            "model": settings.groq_model,
            "messages": [
                {
                    "role": "system",
                    "content": "Respond ONLY with valid raw JSON matching the requested schema. No markdown fences.",
                },
                {"role": "user", "content": prompt},
            ],
            "temperature": 0.1,
            "max_tokens": max_tokens,
        },
        timeout=25.0,
    )
    if resp.status_code >= 400:
        raise RuntimeError(f"Groq HTTP {resp.status_code}: {resp.text[:200]}")

    data = resp.json()
    content = (
        data.get("choices", [{}])[0]
        .get("message", {})
        .get("content", "")
        .strip()
    )
    # Strip optional markdown code fences if present
    content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.MULTILINE).strip()
    return json.loads(content)
