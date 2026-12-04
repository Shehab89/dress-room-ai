"""Read a photo of a clothing item and describe it with the app's clothing database ids.

The web app sends the allowed ids (garment types, colours, patterns, materials,
brands) with each request, so the database has one source of truth
(web/src/data/) and the model can only answer with values the app knows.
"""
import json
import logging
import os

from fastapi import HTTPException

from core.image_synthesis import image_part, post_gemini

logger = logging.getLogger(__name__)

# "gemini-flash-latest" always points at Google's current Flash model.
DEFAULT_VISION_MODEL = "gemini-flash-latest"
MAX_OPTIONS = 400


def _ids(options: dict, key: str) -> list[str]:
    values = options.get(key) or []
    if not isinstance(values, list):
        return []
    return [str(v)[:60] for v in values if isinstance(v, (str, int))][:MAX_OPTIONS]


DETAIL_HINTS = {
    "fit": "How it is cut: e.g. skinny, slim, straight, wide leg, bootcut, flared, baggy for trousers; slim, regular, oversized, cropped for tops; bodycon, fitted, a-line for dresses and skirts.",
    "rise": "Trousers, shorts and skirts only: where the waistband sits.",
    "length": "Trousers: cropped, ankle or full. Skirts and dresses: mini, knee, midi or maxi. Coats and jackets: short, hip, knee or long.",
    "neckline": "Tops and dresses only.",
    "sleeve": "Tops and dresses only.",
    "heel": "Heeled shoes and boots only: flat, low, mid or high.",
    "wash": "Denim only: how light or dark the wash is.",
}


def _detail_options(options: dict) -> dict[str, list[str]]:
    raw = options.get("details") or {}
    if not isinstance(raw, dict):
        return {}
    out = {}
    for key in DETAIL_HINTS:
        values = raw.get(key)
        if isinstance(values, list):
            out[key] = [str(v)[:30] for v in values if isinstance(v, str)][:40]
    return out


def build_schema(options: dict) -> dict:
    level = {"type": "INTEGER", "description": "1 = light/casual, 2 = medium/smart, 3 = warm/dressy"}
    return {
        "type": "OBJECT",
        "properties": {
            "is_clothing": {"type": "BOOLEAN", "description": "False if the photo shows no single clothing item, shoe or accessory."},
            "type": {"type": "STRING", "enum": _ids(options, "types")},
            "color": {"type": "STRING", "enum": _ids(options, "colors"), "description": "Main colour of the item."},
            "pattern": {"type": "STRING", "enum": _ids(options, "patterns")},
            "material": {"type": "STRING", "enum": _ids(options, "materials"), "description": "Best guess from the look of the fabric."},
            "brand": {"type": "STRING", "nullable": True, "description": "Only if a label, tag or logo is readable. Use the exact name from the known brands when it matches."},
            "size": {"type": "STRING", "nullable": True, "description": "Only if a size label is readable, e.g. M, 38, W30 L32."},
            "warmth": level,
            "formality": level,
            "long_sleeves": {"type": "BOOLEAN"},
            "long_length": {"type": "BOOLEAN", "description": "Ankle or floor length (trousers, long skirts and dresses)."},
            "name": {"type": "STRING", "description": "Short name, 2 to 4 words, in the requested language."},
            **({"details": {
                "type": "OBJECT",
                "description": "Finer details you can clearly see. Leave out any that don't apply to this kind of item or that you can't tell.",
                "properties": {
                    key: {"type": "STRING", "enum": values, "nullable": True, "description": DETAIL_HINTS[key]}
                    for key, values in _detail_options(options).items() if values
                },
            }} if _detail_options(options) else {}),
        },
        "required": ["is_clothing", "type", "color", "pattern", "warmth", "formality", "long_sleeves", "long_length", "name"],
    }


def build_prompt(options: dict, lang: str) -> str:
    brands = ", ".join(_ids(options, "brands"))
    language = "Arabic" if lang == "ar" else "English"
    return (
        "You are a careful wardrobe assistant. Look at this photo of one clothing item, shoe or accessory "
        "and describe it for a digital wardrobe. Pick the closest garment type, the main colour and the "
        "pattern from the allowed values. Judge warmth (1 summer, 2 in-between, 3 winter) and formality "
        "(1 casual, 2 smart, 3 dressy) from the item itself. Read the brand and size only from a visible "
        "label, tag or logo; never guess them. "
        f"Known brands: {brands}. "
        f"Write the name in {language}."
    )


def _clamp_level(value) -> int:
    try:
        return min(3, max(1, int(value)))
    except (TypeError, ValueError):
        return 2


def clean_result(raw: dict, options: dict) -> dict:
    """Keep only values the app knows; anything else is dropped rather than trusted."""
    def pick(key: str, opt_key: str):
        value = raw.get(key)
        return value if isinstance(value, str) and value in _ids(options, opt_key) else None

    def text(key: str, limit: int):
        value = raw.get(key)
        return value.strip()[:limit] or None if isinstance(value, str) else None

    brand = text("brand", 60)
    if brand:
        # Snap to the database spelling when it's a known brand.
        known = {b.lower(): b for b in _ids(options, "brands")}
        brand = known.get(brand.lower(), brand)

    return {
        "is_clothing": bool(raw.get("is_clothing", True)),
        "type": pick("type", "types"),
        "color": pick("color", "colors"),
        "pattern": pick("pattern", "patterns"),
        "material": pick("material", "materials"),
        "brand": brand,
        "size": text("size", 20),
        "warmth": _clamp_level(raw.get("warmth")),
        "formality": _clamp_level(raw.get("formality")),
        "long_sleeves": bool(raw.get("long_sleeves")),
        "long_length": bool(raw.get("long_length")),
        "name": text("name", 60),
        "details": _clean_details(raw.get("details"), options),
    }


def _clean_details(raw, options: dict) -> dict:
    """Only known detail values survive; anything else is dropped."""
    if not isinstance(raw, dict):
        return {}
    allowed = _detail_options(options)
    return {k: v for k, v in raw.items() if k in allowed and isinstance(v, str) and v in allowed[k]}


def analyze_item(photo_jpeg: bytes, options: dict, lang: str = "en") -> dict:
    model = os.getenv("GEMINI_VISION_MODEL", DEFAULT_VISION_MODEL)
    body = {
        "contents": [{"parts": [{"text": build_prompt(options, lang)}, image_part(photo_jpeg)]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseSchema": build_schema(options),
            "temperature": 0.2,
        },
    }
    payload = post_gemini(model, body, "photo reader")
    try:
        text = payload["candidates"][0]["content"]["parts"][0]["text"]
        raw = json.loads(text)
    except (KeyError, IndexError, TypeError, ValueError):
        logger.warning("Unreadable analysis response: %s", str(payload)[:300])
        raise HTTPException(status_code=422, detail="Couldn't read this photo. Try another one with the whole item in view.")
    if not isinstance(raw, dict):
        raise HTTPException(status_code=422, detail="Couldn't read this photo. Try another one with the whole item in view.")
    return clean_result(raw, options)
