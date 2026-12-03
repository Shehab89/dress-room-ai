import io

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

# Uploads larger than this are rejected before they are decoded.
MAX_UPLOAD_BYTES = 10 * 1024 * 1024
# Longest side an image is scaled down to. Pose detection and image synthesis
# gain nothing from 12 MP phone photos, and smaller images are much faster.
MAX_IMAGE_SIDE = 1600


def read_upload(file: UploadFile) -> bytes:
    """Validate an uploaded image's type and size and return its bytes."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Please upload a JPEG or PNG image.",
        )

    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image is too large. The limit is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    return data


def load_image(data: bytes) -> Image.Image:
    """Decode image bytes into an upright RGB image of bounded size.

    Phone cameras store rotation in EXIF instead of rotating pixels, so without
    exif_transpose a portrait photo is analysed lying on its side.
    """
    try:
        image = Image.open(io.BytesIO(data))
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=400, detail="The file could not be read as an image.") from exc

    image.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE))
    return image


def to_jpeg(image: Image.Image, quality: int = 90) -> bytes:
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=quality)
    return buffer.getvalue()
