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


def build_clean_photo_instruction(description: str = "") -> str:
    detail = f" The item is: {description}." if description else ""
    return (
        "Turn this phone photo of a clothing item into a clean e-commerce product photo."
        f"{detail} Show only the garment, centred, laid flat or on an invisible mannequin, "
        "on a plain pure white background with soft even studio light and a faint natural shadow. "
        "Keep the exact colour, pattern, fabric texture, buttons, logos and proportions of the "
        "real item. Do not add or remove details, do not change the colour, and remove any "
        "hands, hangers, people, room or clutter. Square framing."
    )


def build_product_photo_prompt(description: str) -> str:
    return (
        f"Realistic e-commerce product photo of {description}. Only the garment, centred, "
        "laid flat or on an invisible mannequin, on a plain pure white background, soft even "
        "studio lighting, faint natural shadow, crisp fabric texture, no model, no text, no logo. "
        "Square framing."
    )


def _needs_billing(body: str) -> bool:
    """True when Google refuses because this model has no free-tier quota at all."""
    return "FreeTier" in body and "limit: 0" in body


def post_gemini(model: str, body: dict, what: str) -> dict:
    """POST a generateContent request with retries and return the JSON payload.

    `what` names the feature in user-facing error messages, e.g. "try-on engine".
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail=f"The {what} is not configured on the server.")

    url = f"{GEMINI_API_BASE}/models/{model}:generateContent"
    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = requests.post(url, json=body, headers=headers, timeout=TIMEOUT_SECONDS)
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_error = exc
            logger.warning("Gemini request failed (attempt %d): %s", attempt, exc)
            continue

        if response.status_code in RETRYABLE_STATUS and attempt < MAX_ATTEMPTS:
            logger.warning("Gemini returned %d, retrying", response.status_code)
            continue

        if response.status_code == 402 or (response.status_code == 429 and _needs_billing(response.text)):
            logger.warning("Gemini needs billing or credits for %s: %s", model, response.text[:300])
            raise HTTPException(
                status_code=402,
                detail=f"The {what} needs billing turned on for the Google AI account.",
            )
        if response.status_code == 429:
            if _needs_billing(response.text):
                logger.warning("Gemini quota is 0 on the free tier for %s", model)
                raise HTTPException(
                    status_code=402,
                    detail=f"The {what} needs billing turned on for the Google AI account.",
                )
            raise HTTPException(status_code=429, detail=f"The {what} is busy. Please try again in a minute.")
        if not response.ok:
            logger.error("Gemini error %d: %s", response.status_code, response.text[:500])
            raise HTTPException(status_code=502, detail=f"The {what} could not process this photo.")

        try:
            return response.json()
        except ValueError:
            logger.error("Gemini returned non-JSON response")
            raise HTTPException(status_code=502, detail=f"The {what} returned an unexpected response.")

    if isinstance(last_error, requests.Timeout):
        raise HTTPException(status_code=504, detail=f"The {what} took too long. Please try again.")
    raise HTTPException(status_code=502, detail=f"Could not reach the {what}.")


def _call_image_model(parts: list[dict], what: str) -> tuple[bytes, str]:
    """Send parts to the Gemini image model and return the first image it answers with."""
    model = os.getenv("GEMINI_IMAGE_MODEL", DEFAULT_IMAGE_MODEL)
    body = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }
    payload = post_gemini(model, body, what)
    image = _extract_image(payload)
    if image is None:
        # Usually a safety block: the model answers without an image.
        reasons = [c.get("finishReason") for c in payload.get("candidates") or []]
        block = (payload.get("promptFeedback") or {}).get("blockReason")
        logger.warning("No image in response (finishReason=%s, blockReason=%s)", reasons, block)
        raise HTTPException(
            status_code=422,
            detail=f"The {what} couldn't create an image from this photo. Try a different photo.",
        )
    return image


def image_part(jpeg: bytes) -> dict:
    return {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(jpeg).decode("ascii")}}


def generate_virtual_tryon(user_image_bytes: bytes, garment_prompt: str) -> tuple[bytes, str]:
    """Render the described garment onto the user's photo (JPEG bytes).

    Returns the generated image bytes and their media type.
    """
    return _call_image_model(
        [{"text": build_tryon_instruction(garment_prompt)}, image_part(user_image_bytes)],
        "try-on engine",
    )


def clean_product_photo(photo_bytes: bytes, description: str = "") -> tuple[bytes, str]:
    """Turn a phone photo of a garment (JPEG bytes) into a clean white-background product photo."""
    return _call_image_model(
        [{"text": build_clean_photo_instruction(description)}, image_part(photo_bytes)],
        "photo clean-up",
    )


def generate_product_photo(description: str) -> tuple[bytes, str]:
    """Create a product photo from a text description (used for the demo wardrobe)."""
    return _call_image_model([{"text": build_product_photo_prompt(description)}], "photo generator")
