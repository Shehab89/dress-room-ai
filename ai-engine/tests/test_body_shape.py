import numpy as np
import pytest

from core.body_shape import classify_body_shape, silhouette_width


@pytest.mark.parametrize(
    "shoulder, waist, hip, expected",
    [
        (100, 70, 100, "Hourglass"),
        (100, 90, 100, "Rectangle"),
        (100, None, 100, "Rectangle"),
        (120, 85, 100, "Inverted Triangle"),
        (90, 70, 100, "Pear"),
        (100, 102, 100, "Apple"),
    ],
)
def test_classify_body_shape(shoulder, waist, hip, expected):
    assert classify_body_shape(shoulder, waist, hip) == expected


def test_every_shape_is_reachable():
    cases = [(100, 70, 100), (100, 90, 100), (120, 85, 100), (90, 70, 100), (100, 102, 100)]
    assert {classify_body_shape(*c) for c in cases} == {
        "Hourglass", "Rectangle", "Inverted Triangle", "Pear", "Apple"
    }


def test_classify_rejects_zero_width():
    with pytest.raises(ValueError):
        classify_body_shape(0, None, 100)


def test_silhouette_width_ignores_detached_arm():
    mask = np.zeros((3, 30))
    mask[1, 10:20] = 1  # torso
    mask[1, 22:25] = 1  # arm, separated by a gap
    assert silhouette_width(mask, 1, 15) == 10


def test_silhouette_width_zero_when_center_is_background():
    mask = np.zeros((3, 30))
    mask[1, 0:5] = 1
    assert silhouette_width(mask, 1, 15) == 0
