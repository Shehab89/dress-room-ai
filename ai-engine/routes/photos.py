import logging

from fastapi import APIRouter, File, Form, Header, HTTPException, Response, UploadFile
from fastapi.concurrency import run_in_threadpool

from core.credits import credits_left, spend_credit, token_from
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
    authorization: str | None = Header(None),
):
    """Return a clean product photo of the garment in the upload.

    The X-Photo-Method header says how it was made: "ai" (Gemini re-drew it) or
    "cutout" (the item was cut out and placed on a plain background).
    """
    description = description.strip()[:MAX_DESCRIPTION_LENGTH]
    image_bytes = to_jpeg(load_image(read_upload(file)))
    token = token_from(authorization)
    left = -1
    try:
        # AI pictures are limited per tester; without credit (or signed out) use the free cut-out.
        try:
            has_credit = await run_in_threadpool(credits_left, token) != 0
        except HTTPException:
            has_credit = False
        if not has_credit:
            raise HTTPException(status_code=402, detail="no_credits")
        content, media_type = await run_in_threadpool(clean_product_photo, image_bytes, description)
        method = "ai"
        left = await run_in_threadpool(spend_credit, token)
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
        headers={"Cache-Control": "no-store", "X-Photo-Method": method, "X-Credits-Left": str(left)},
    )
