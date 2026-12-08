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


def find_face(image: Image.Image) -> tuple[int, int, int, int] | None:
    """Padded square box (left, top, right, bottom) around the largest face, or None."""
    try:
        with _lock:
            result = _get_detector().process(np.array(image.convert("RGB")))
        if not result.detections:
            return None
        best = max(result.detections, key=lambda d: d.location_data.relative_bounding_box.width)
        return face_box(image.width, image.height, best.location_data.relative_bounding_box)
    except Exception:
        logger.exception("Face detection failed")
        return None


def paste_face(base: Image.Image, patch: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """Blend `patch` (the redrawn face crop) back into `base` at `box`, with soft edges.

    Only the middle of the crop is taken (an ellipse fading out towards the edges),
    so the hair, clothes and background around it stay exactly as they were.
    """
    from PIL import ImageDraw, ImageFilter

    left, top, right, bottom = box
    w, h = right - left, bottom - top
    patch = patch.convert("RGB").resize((w, h), Image.LANCZOS)
    mask = Image.new("L", (w, h), 0)
    inset_x, inset_y = int(w * 0.2), int(h * 0.14)
    ImageDraw.Draw(mask).ellipse((inset_x, inset_y, w - inset_x, h - inset_y), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(2, w // 14)))
    out = base.convert("RGB").copy()
    out.paste(patch, (left, top), mask)
    return out
