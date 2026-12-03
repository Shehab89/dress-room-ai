import threading

import numpy as np
from PIL import Image

from core.body_shape import classify_body_shape, silhouette_width

# ==========================================
# MediaPipe Pose Initialization
# ==========================================
# The model is loaded lazily, once, and guarded by a lock: a MediaPipe graph is
# not safe to call from several request threads at the same time.
_pose = None
_pose_lock = threading.Lock()


def _get_pose():
    global _pose
    if _pose is None:
        import mediapipe as mp

        _pose = mp.solutions.pose.Pose(
            static_image_mode=True,
            model_complexity=2,
            enable_segmentation=True,
            min_detection_confidence=0.5,
        )
    return _pose


# Landmark indices from MediaPipe's 33-point pose model.
LEFT_SHOULDER, RIGHT_SHOULDER = 11, 12
LEFT_HIP, RIGHT_HIP = 23, 24
MIN_VISIBILITY = 0.5


def extract_body_metrics(image: Image.Image) -> dict:
    """Measure shoulder, waist and hip widths from a front-facing full-body photo.

    Widths are measured on the person's silhouette (segmentation mask) along the
    shoulder line, the waist (narrowest row between shoulders and hips) and the
    hip line. Landmark-only distances are a poor proxy: MediaPipe's hip points are
    hip *joints*, which sit well inside the visible hip line.
    """
    image_np = np.array(image)
    height, width = image_np.shape[:2]

    with _pose_lock:
        results = _get_pose().process(image_np)

    if not results.pose_landmarks:
        return {"error": "No person detected. Use a well-lit, full-body photo facing the camera."}

    lm = results.pose_landmarks.landmark
    key_points = [lm[i] for i in (LEFT_SHOULDER, RIGHT_SHOULDER, LEFT_HIP, RIGHT_HIP)]
    if any(p.visibility < MIN_VISIBILITY for p in key_points):
        return {"error": "Shoulders and hips must be clearly visible. Stand facing the camera with your full body in frame."}

    ls, rs, lh, rh = [(p.x * width, p.y * height) for p in key_points]
    shoulder_y = (ls[1] + rs[1]) / 2
    hip_y = (lh[1] + rh[1]) / 2
    center_x = int((ls[0] + rs[0] + lh[0] + rh[0]) / 4)
    torso = hip_y - shoulder_y
    if torso <= 0:
        return {"error": "Could not read your posture. Please stand upright facing the camera."}

    mask = results.segmentation_mask
    if mask is not None:
        # The silhouette's shoulder line sits a little below the shoulder joints,
        # and the widest part of the hips a little below the hip joints.
        shoulder_w = silhouette_width(mask, int(shoulder_y + 0.08 * torso), center_x)
        hip_w = max(
            silhouette_width(mask, int(hip_y + f * torso), center_x) for f in (0.0, 0.1, 0.2)
        )
        waist_rows = range(int(shoulder_y + 0.45 * torso), int(shoulder_y + 0.85 * torso) + 1)
        waist_widths = [silhouette_width(mask, r, center_x) for r in waist_rows]
        waist_w = min((w for w in waist_widths if w > 0), default=0)
        method = "silhouette"
    else:
        shoulder_w = float(np.hypot(ls[0] - rs[0], ls[1] - rs[1]))
        hip_w = float(np.hypot(lh[0] - rh[0], lh[1] - rh[1]))
        waist_w = 0
        method = "landmarks"

    if shoulder_w <= 0 or hip_w <= 0:
        return {"error": "Could not separate you from the background. Try a plain background and arms slightly away from your body."}

    waist = waist_w if waist_w > 0 else None
    return {
        "shoulder_width_relative": round(shoulder_w / width, 4),
        "waist_width_relative": round(waist / width, 4) if waist else None,
        "hip_width_relative": round(hip_w / width, 4),
        "shoulder_to_hip_ratio": round(shoulder_w / hip_w, 4),
        "waist_to_hip_ratio": round(waist / hip_w, 4) if waist else None,
        "estimated_body_shape": classify_body_shape(shoulder_w, waist, hip_w),
        "method": method,
    }
