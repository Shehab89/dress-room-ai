import logging

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile

from core.image_synthesis import generate_virtual_tryon
from core.image_utils import load_image, read_upload, to_jpeg

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tryon", tags=["Virtual Try-On"])

MAX_PROMPT_LENGTH = 500


# Sync endpoint: the outbound HTTP call is blocking, so it runs in the thread pool.
@router.post("/generate")
def process_virtual_tryon(
    file: UploadFile = File(...),
    garment_prompt: str = Form(...),
):
    """Render the described garment onto the user's photo and return the image."""
    prompt = garment_prompt.strip()
    if not prompt:
        raise HTTPException(status_code=400, detail="Please describe the clothing to try on.")
    if len(prompt) > MAX_PROMPT_LENGTH:
        raise HTTPException(
            status_code=400,
            detail=f"The clothing description is too long (max {MAX_PROMPT_LENGTH} characters).",
        )

    # Normalise to an upright, reasonably sized JPEG; the engine expects JPEG.
    image_bytes = to_jpeg(load_image(read_upload(file)))

    try:
        content, media_type = generate_virtual_tryon(image_bytes, prompt)
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected try-on failure")
        raise HTTPException(status_code=500, detail="Something went wrong while generating your look.")

    return Response(content=content, media_type=media_type, headers={"Cache-Control": "no-store"})
