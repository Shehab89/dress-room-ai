import json
import logging

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from core.image_utils import load_image, read_upload, to_jpeg
from core.item_analysis import analyze_item

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/items", tags=["Wardrobe items"])

MAX_OPTIONS_BYTES = 64 * 1024


@router.post("/analyze")
def analyze(
    file: UploadFile = File(...),
    options: str = Form(...),
    lang: str = Form("en"),
):
    """Describe the clothing item in the photo using the ids the app sends in `options`."""
    if len(options) > MAX_OPTIONS_BYTES:
        raise HTTPException(status_code=400, detail="Too many options.")
    try:
        parsed = json.loads(options)
    except ValueError:
        raise HTTPException(status_code=400, detail="Options must be JSON.")
    if not isinstance(parsed, dict) or not parsed.get("types") or not parsed.get("colors"):
        raise HTTPException(status_code=400, detail="Options need at least types and colors.")

    image_bytes = to_jpeg(load_image(read_upload(file)), quality=85)
    try:
        return {"data": analyze_item(image_bytes, parsed, "ar" if lang == "ar" else "en")}
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected item analysis failure")
        raise HTTPException(status_code=500, detail="Something went wrong while reading your photo.")
