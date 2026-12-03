import logging
import os

import requests
from dotenv import load_dotenv
from fastapi import HTTPException

# ==========================================
# Nano Banana 2 (Gemini 3 Flash Image) Integration
# ==========================================
load_dotenv()

logger = logging.getLogger(__name__)

TIMEOUT_SECONDS = float(os.getenv("NANO_BANANA_TIMEOUT_SECONDS", "60"))
# One retry for transient failures (timeouts, connection resets, 502/503/504).
MAX_ATTEMPTS = 2
RETRYABLE_STATUS = {502, 503, 504}


def generate_virtual_tryon(user_image_bytes: bytes, garment_prompt: str) -> tuple[bytes, str]:
    """Send the user's photo and garment description to the image engine.

    Returns the generated image bytes and their media type.
    """
    api_url = os.getenv("NANO_BANANA_API_URL")
    if not api_url:
        raise HTTPException(
            status_code=503,
            detail="Virtual try-on is not configured on the server.",
        )

    files = {"base_image": ("user_photo.jpg", user_image_bytes, "image/jpeg")}
    data = {
        "prompt": garment_prompt,
        "mode": "in-painting",
        "target_area": "clothing",  # preserve the face and background
    }

    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = requests.post(api_url, files=files, data=data, timeout=TIMEOUT_SECONDS)
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_error = exc
            logger.warning("Try-on request failed (attempt %d): %s", attempt, exc)
            continue

        if response.status_code in RETRYABLE_STATUS and attempt < MAX_ATTEMPTS:
            logger.warning("Try-on engine returned %d, retrying", response.status_code)
            continue

        if response.status_code == 429:
            raise HTTPException(status_code=429, detail="The try-on engine is busy. Please try again in a minute.")
        if not response.ok:
            logger.error("Try-on engine error %d: %s", response.status_code, response.text[:500])
            raise HTTPException(status_code=502, detail="The try-on engine could not generate this look.")

        media_type = response.headers.get("content-type", "").split(";")[0].strip()
        if not media_type.startswith("image/"):
            logger.error("Try-on engine returned non-image content: %s", media_type)
            raise HTTPException(status_code=502, detail="The try-on engine returned an unexpected response.")
        return response.content, media_type

    if isinstance(last_error, requests.Timeout):
        raise HTTPException(status_code=504, detail="The try-on engine took too long. Please try again.")
    raise HTTPException(status_code=502, detail="Could not reach the try-on engine.")
