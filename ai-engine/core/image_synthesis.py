import base64
import logging
import os

import requests
from dotenv import load_dotenv
from fastapi import HTTPException

# ==========================================
# Nano Banana 2 (Gemini image model) integration
# ==========================================
# Calls the Gemini API's generateContent endpoint with the user's photo and an
# editing instruction, and returns the edited image.
# Docs: https://ai.google.dev/gemini-api/docs/image-generation
load_dotenv()

logger = logging.getLogger(__name__)

GEMINI_API_BASE = os.getenv("GEMINI_API_BASE", "https://generativelanguage.googleapis.com/v1beta")
DEFAULT_IMAGE_MODEL = "gemini-3.1-flash-image"  # "Nano Banana 2"
TIMEOUT_SECONDS = float(os.getenv("TRYON_TIMEOUT_SECONDS", "90"))
# One retry for transient failures (timeouts, connection resets, 500/502/503/504).
MAX_ATTEMPTS = 2
RETRYABLE_STATUS = {500, 502, 503, 504}


def build_tryon_instruction(garment_prompt: str) -> str:
    return (
        "Virtual try-on. Edit this photo so the person is wearing "
        f"{garment_prompt}. Keep the person's face, hair, skin tone, body shape, "
        "pose, and the background exactly the same. Change only the clothing, "
        "make it fit naturally with realistic fabric, folds and lighting, and "
        "keep the same framing and aspect ratio."
    )


def _extract_image(payload: dict) -> tuple[bytes, str] | None:
    for candidate in payload.get("candidates") or []:
        for part in (candidate.get("content") or {}).get("parts") or []:
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return base64.b64decode(inline["data"]), mime
    return None


def generate_virtual_tryon(user_image_bytes: bytes, garment_prompt: str) -> tuple[bytes, str]:
    """Render the described garment onto the user's photo (JPEG bytes).

    Returns the generated image bytes and their media type.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="Virtual try-on is not configured on the server.")

    model = os.getenv("GEMINI_IMAGE_MODEL", DEFAULT_IMAGE_MODEL)
    url = f"{GEMINI_API_BASE}/models/{model}:generateContent"
    body = {
        "contents": [{
            "parts": [
                {"text": build_tryon_instruction(garment_prompt)},
                {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(user_image_bytes).decode("ascii")}},
            ]
        }],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }
    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = requests.post(url, json=body, headers=headers, timeout=TIMEOUT_SECONDS)
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_error = exc
            logger.warning("Try-on request failed (attempt %d): %s", attempt, exc)
            continue

        if response.status_code in RETRYABLE_STATUS and attempt < MAX_ATTEMPTS:
            logger.warning("Image model returned %d, retrying", response.status_code)
            continue

        if response.status_code == 429:
            raise HTTPException(status_code=429, detail="The try-on engine is busy. Please try again in a minute.")
        if not response.ok:
            logger.error("Image model error %d: %s", response.status_code, response.text[:500])
            raise HTTPException(status_code=502, detail="The try-on engine could not generate this look.")

        try:
            payload = response.json()
        except ValueError:
            logger.error("Image model returned non-JSON response")
            raise HTTPException(status_code=502, detail="The try-on engine returned an unexpected response.")

        image = _extract_image(payload)
        if image is None:
            # Usually a safety block: the model answers without an image.
            reasons = [c.get("finishReason") for c in payload.get("candidates") or []]
            block = (payload.get("promptFeedback") or {}).get("blockReason")
            logger.warning("No image in response (finishReason=%s, blockReason=%s)", reasons, block)
            raise HTTPException(
                status_code=422,
                detail="The try-on engine couldn't generate this look from your photo. Try a different photo or item.",
            )
        return image

    if isinstance(last_error, requests.Timeout):
        raise HTTPException(status_code=504, detail="The try-on engine took too long. Please try again.")
    raise HTTPException(status_code=502, detail="Could not reach the try-on engine.")
