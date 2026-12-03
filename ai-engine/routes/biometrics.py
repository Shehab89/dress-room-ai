import logging

from fastapi import APIRouter, File, HTTPException, UploadFile

from core.image_utils import load_image, read_upload
from core.mediapipe_utils import extract_body_metrics

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/biometrics", tags=["Biometrics"])


# A plain `def` endpoint runs in FastAPI's thread pool, so CPU-heavy pose
# detection does not block the event loop for other requests.
@router.post("/analyze")
def analyze_body_shape(file: UploadFile = File(...)):
    """Estimate body proportions and shape from a full-body photo."""
    image = load_image(read_upload(file))

    try:
        metrics = extract_body_metrics(image)
    except Exception:
        logger.exception("Biometric analysis failed")
        raise HTTPException(status_code=500, detail="Body analysis failed. Please try another photo.")

    if "error" in metrics:
        raise HTTPException(status_code=422, detail=metrics["error"])

    return {"success": True, "filename": file.filename, "data": metrics}
