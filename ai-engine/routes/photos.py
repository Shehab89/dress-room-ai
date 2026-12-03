import logging

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile
from fastapi.concurrency import run_in_threadpool

from core.cutout import CutoutError, tidy_photo
from core.image_synthesis import clean_product_photo
from core.image_utils import load_image, read_upload, to_jpeg

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/photos", tags=["Clothing photos"])

MAX_DESCRIPTION_LENGTH = 200

# When the AI image model can't help (no key, no quota, busy, down), fall back to
# the free on-server cut-out so the user still gets a tidy photo.
FALLBACK_STATUS = {402, 429, 502, 503, 504}


@router.post("/clean")
async def clean_photo(
    file: UploadFile = File(...),
    description: str = Form(""),
):
    """Return a clean product photo of the garment in the upload.

    The X-Photo-Method header says how it was made: "ai" (Gemini re-drew it) or
    "cutout" (the item was cut out and placed on a plain background).
    """
    description = description.strip()[:MAX_DESCRIPTION_LENGTH]
    image_bytes = to_jpeg(load_image(read_upload(file)))
    try:
        content, media_type = await run_in_threadpool(clean_product_photo, image_bytes, description)
        method = "ai"
    except HTTPException as exc:
        if exc.status_code not in FALLBACK_STATUS:
            raise
        logger.info("AI photo clean-up unavailable (%d), using cut-out", exc.status_code)
        try:
            content, media_type = await run_in_threadpool(tidy_photo, image_bytes), "image/jpeg"
        except CutoutError:
            raise HTTPException(status_code=422, detail="Couldn't find the item in this photo. Try a photo with the item filling more of the frame.")
        except Exception:
            logger.exception("Cut-out failed")
            raise exc
        method = "cutout"
    except Exception:
        logger.exception("Unexpected photo clean-up failure")
        raise HTTPException(status_code=500, detail="Something went wrong while cleaning up your photo.")
    return Response(
        content=content,
        media_type=media_type,
        headers={"Cache-Control": "no-store", "X-Photo-Method": method},
    )
