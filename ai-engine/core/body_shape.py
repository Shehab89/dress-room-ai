"""Pure body-shape logic, kept free of MediaPipe so it can be unit tested."""

from typing import Optional

import numpy as np

BODY_SHAPES = ("Hourglass", "Pear", "Rectangle", "Apple", "Inverted Triangle")

# Shoulders and hips within this fraction of each other count as balanced.
BALANCE_TOLERANCE = 0.05
# A waist at or below this fraction of the narrower of shoulders/hips is "defined".
DEFINED_WAIST_RATIO = 0.75


def classify_body_shape(shoulder: float, waist: Optional[float], hip: float) -> str:
    """Classify a body shape from front-view widths (any consistent unit).

    Without a waist measurement Hourglass and Apple cannot be told apart from
    Rectangle, so balanced proportions fall back to Rectangle.
    """
    if shoulder <= 0 or hip <= 0:
        raise ValueError("shoulder and hip widths must be positive")

    if waist is not None and waist >= hip and waist >= shoulder * 0.9:
        return "Apple"

    ratio = shoulder / hip
    if ratio > 1 + BALANCE_TOLERANCE:
        return "Inverted Triangle"
    if ratio < 1 - BALANCE_TOLERANCE:
        return "Pear"

    if waist is not None and waist <= DEFINED_WAIST_RATIO * min(shoulder, hip):
        return "Hourglass"
    return "Rectangle"


def silhouette_width(mask: np.ndarray, row: int, center_x: int, threshold: float = 0.5) -> int:
    """Width in pixels of the body region crossing `row` that contains `center_x`.

    Only the run of pixels connected to the body's centre line is counted, so an
    arm held away from the torso does not inflate the measurement.
    """
    height, width = mask.shape
    row = int(np.clip(row, 0, height - 1))
    center_x = int(np.clip(center_x, 0, width - 1))
    line = mask[row] > threshold
    if not line[center_x]:
        return 0

    left = center_x
    while left > 0 and line[left - 1]:
        left -= 1
    right = center_x
    while right < width - 1 and line[right + 1]:
        right += 1
    return right - left + 1
