import json
import logging

import base64

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from core.image_utils import load_image, read_upload, to_jpeg
from core.item_analysis import analyze_item
from core.product_link import fetch_product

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


@router.post("/from-link")
def from_link(url: str = Form(...)):
    """Photo, name and brand of a product from its store link, for quick wardrobe entry."""
    if len(url) > 2000:
        raise HTTPException(status_code=400, detail="That link is too long.")
    info, image_bytes = fetch_product(url)
    jpeg = to_jpeg(load_image(image_bytes), quality=85)
    return {
        "title": info["title"],
        "brand": info["brand"],
        "image": "data:image/jpeg;base64," + base64.b64encode(jpeg).decode(),
    }
