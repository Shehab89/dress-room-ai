import logging

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile

from core.image_synthesis import clean_product_photo
from core.image_utils import load_image, read_upload, to_jpeg

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/photos", tags=["Clothing photos"])

MAX_DESCRIPTION_LENGTH = 200


@router.post("/clean")
def clean_photo(
    file: UploadFile = File(...),
    description: str = Form(""),
):
    """Return a clean, white-background product photo of the garment in the upload."""
    description = description.strip()[:MAX_DESCRIPTION_LENGTH]
    image_bytes = to_jpeg(load_image(read_upload(file)))
    try:
        content, media_type = clean_product_photo(image_bytes, description)
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected photo clean-up failure")
        raise HTTPException(status_code=500, detail="Something went wrong while cleaning up your photo.")
    return Response(content=content, media_type=media_type, headers={"Cache-Control": "no-store"})
