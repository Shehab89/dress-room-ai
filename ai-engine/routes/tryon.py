import logging

from fastapi import APIRouter, File, Form, Header, HTTPException, Response, UploadFile

from core.credits import require_credit, spend_credit, token_from

from core.image_synthesis import generate_virtual_tryon
from core.image_utils import load_image, read_upload, to_jpeg

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tryon", tags=["Virtual Try-On"])

MAX_PROMPT_LENGTH = 800
MAX_PERSON_LENGTH = 600
MAX_GARMENTS = 6
GARMENT_SIDE = 768


def _shrink(image, side: int):
    image.thumbnail((side, side))
    return image


# Sync endpoint: the outbound HTTP call is blocking, so it runs in the thread pool.
@router.post("/generate")
def process_virtual_tryon(
    file: UploadFile | None = File(None),
    garment_prompt: str = Form(...),
    garments: list[UploadFile] = File(default=[]),
    person: str = Form(""),
    gender: str = Form(""),
    variant: int = Form(0),
    authorization: str | None = Header(None),
):
    """Full-length photo of the user, standing, wearing the outfit.

    `garments` are optional photos of the outfit's pieces (in the order of
    `garment_prompt`); `person` is optional context such as gender, age, height
    and usual sizes.
    """
    prompt = garment_prompt.strip()
    if not prompt:
        raise HTTPException(status_code=400, detail="Please describe the clothing to try on.")
    if len(prompt) > MAX_PROMPT_LENGTH:
        raise HTTPException(
            status_code=400,
            detail=f"The clothing description is too long (max {MAX_PROMPT_LENGTH} characters).",
        )

    # Each tester has a limited number of AI pictures (see core/credits.py).
    token = token_from(authorization)
    require_credit(token)

    # Normalise to an upright, reasonably sized JPEG; the engine expects JPEG.
    # No photo of the user: show the outfit on a faceless mannequin with their build.
    image_bytes = to_jpeg(load_image(read_upload(file))) if file is not None else None
    if len(garments) > MAX_GARMENTS:
        raise HTTPException(status_code=400, detail=f"Too many garment photos (max {MAX_GARMENTS}).")
    # Garment photos only need to show the piece; smaller is faster to send and to read.
    garment_bytes = [to_jpeg(_shrink(load_image(read_upload(g)), GARMENT_SIDE), quality=85) for g in garments]
    person = person.strip()[:MAX_PERSON_LENGTH]
    gender = gender if gender in ("women", "men") else ""

    try:
        content, media_type = generate_virtual_tryon(image_bytes, prompt, garment_bytes, person, gender, variant)
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected try-on failure")
        raise HTTPException(status_code=500, detail="Something went wrong while generating your look.")

    left = spend_credit(token)
    return Response(content=content, media_type=media_type, headers={"Cache-Control": "no-store", "X-Credits-Left": str(left)})
