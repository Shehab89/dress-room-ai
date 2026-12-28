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
# The detectors work on tiny inputs anyway, and find positions relative to the picture:
# giving them a 2K picture only costs memory.
DETECT_SIDE = 1024


def _for_detection(image: Image.Image) -> np.ndarray:
    small = image.convert("RGB")
    if max(small.size) > DETECT_SIDE:
        small = small.resize(
            (round(small.width * DETECT_SIDE / max(small.size)), round(small.height * DETECT_SIDE / max(small.size))),
            Image.BILINEAR,
        )
    return np.array(small)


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
            result = _get_detector().process(_for_detection(image))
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
            result = _get_detector().process(_for_detection(image))
        if not result.detections:
            return None
        best = max(result.detections, key=lambda d: d.location_data.relative_bounding_box.width)
        return face_box(image.width, image.height, best.location_data.relative_bounding_box)
    except Exception:
        logger.exception("Face detection failed")
        return None


def paste_face(
    base: Image.Image, patch: Image.Image, box: tuple[int, int, int, int], inset: tuple[float, float] = (0.2, 0.14),
) -> Image.Image:
    """Blend `patch` (the redrawn face crop) back into `base` at `box`, with soft edges.

    Only the middle of the crop is taken (an ellipse fading out towards the edges),
    so the hair, clothes and background around it stay exactly as they were.
    """
    from PIL import ImageDraw, ImageFilter

    left, top, right, bottom = box
    w, h = right - left, bottom - top
    patch = patch.convert("RGB").resize((w, h), Image.LANCZOS)
    mask = Image.new("L", (w, h), 0)
    inset_x, inset_y = int(w * inset[0]), int(h * inset[1])
    ImageDraw.Draw(mask).ellipse((inset_x, inset_y, w - inset_x, h - inset_y), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(2, w // 14)))
    out = base.convert("RGB").copy()
    out.paste(patch, (left, top), mask)
    return out


# MediaPipe pose landmarks of the feet: ankles, heels and toes, both sides.
FOOT_LANDMARKS = (27, 28, 29, 30, 31, 32)


def feet_box(width: int, height: int, points: list[tuple[float, float]]) -> tuple[int, int, int, int] | None:
    """Square box (left, top, right, bottom) around both feet, padded so the soft-edged
    blend covers the whole shoes and a little trouser hem."""
    if len(points) < 2:
        return None
    xs = [x * width for x, _ in points]
    ys = [y * height for _, y in points]
    span = max(max(xs) - min(xs), max(ys) - min(ys), height * 0.06)
    side = min(int(span * 1.7), width, height)
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    left = int(min(max(0, cx - side / 2), width - side))
    top = int(min(max(0, cy - side / 2), height - side))
    return (left, top, left + side, top + side) if side > 24 else None


_feet_pose = None
_feet_lock = threading.Lock()


def _get_feet_pose():
    """A lighter pose model than the body measurements use: no silhouette, far less memory."""
    global _feet_pose
    if _feet_pose is None:
        import mediapipe as mp

        _feet_pose = mp.solutions.pose.Pose(static_image_mode=True, model_complexity=1, min_detection_confidence=0.5)
    return _feet_pose


def release_models() -> None:
    """Free the detectors when other work needs the memory; they reload in under a second."""
    global _detector, _feet_pose
    with _lock:
        if _detector is not None:
            _detector.close()
            _detector = None
    with _feet_lock:
        if _feet_pose is not None:
            _feet_pose.close()
            _feet_pose = None


def find_feet(image: Image.Image) -> tuple[int, int, int, int] | None:
    """Box around both feet in a full-length picture, or None."""
    try:
        with _feet_lock:
            result = _get_feet_pose().process(_for_detection(image))
        if not result.pose_landmarks:
            return None
        lm = result.pose_landmarks.landmark
        points = [(lm[i].x, lm[i].y) for i in FOOT_LANDMARKS if lm[i].visibility >= 0.3]
        return feet_box(image.width, image.height, points)
    except Exception:
        logger.exception("Feet detection failed")
        return None
