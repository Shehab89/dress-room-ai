"""Close-up of the user's face, sent to the try-on model next to the full photo.

In a full-body photo the face is a few dozen pixels wide, so the image model
redraws it from very little and the result drifts from the real person. A
sharp crop of the face gives it the detail it needs to keep them recognisable.
"""
import io
import logging
import threading

import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

_detector = None
_lock = threading.Lock()
FACE_SIZE = 512


def _get_detector():
    global _detector
    if _detector is None:
        import mediapipe as mp

        # model_selection=1: faces up to ~5 m from the camera (full-body photos).
        _detector = mp.solutions.face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.5)
    return _detector


def face_box(width: int, height: int, box) -> tuple[int, int, int, int] | None:
    """Square crop around a detected face (relative box), padded to include hair and chin."""
    x, y, w, h = box.xmin * width, box.ymin * height, box.width * width, box.height * height
    if w < 12 or h < 12:
        return None
    side = max(w, h) * 2.0
    cx, cy = x + w / 2, y + h / 2 - h * 0.1
    left = int(max(0, cx - side / 2))
    top = int(max(0, cy - side / 2))
    right = int(min(width, cx + side / 2))
    bottom = int(min(height, cy + side / 2))
    return (left, top, right, bottom) if right - left > 12 and bottom - top > 12 else None


def crop_face(photo_jpeg: bytes) -> bytes | None:
    """JPEG close-up of the largest face in the photo, or None when there's none (or on any error)."""
    try:
        image = Image.open(io.BytesIO(photo_jpeg)).convert("RGB")
        with _lock:
            result = _get_detector().process(np.array(image))
        if not result.detections:
            return None
        best = max(result.detections, key=lambda d: d.location_data.relative_bounding_box.width)
        crop = face_box(image.width, image.height, best.location_data.relative_bounding_box)
        if crop is None:
            return None
        face = image.crop(crop)
        face.thumbnail((FACE_SIZE, FACE_SIZE))
        buffer = io.BytesIO()
        face.save(buffer, format="JPEG", quality=92)
        return buffer.getvalue()
    except Exception:  # the face crop is a bonus; never fail the try-on over it
        logger.exception("Face crop failed")
        return None
