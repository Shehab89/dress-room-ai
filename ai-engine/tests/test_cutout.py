import io
import os

import pytest
from PIL import Image, ImageDraw

from core import cutout

MODEL_DIR = os.getenv("CUTOUT_MODEL_DIR")
needs_model = pytest.mark.skipif(
    not (MODEL_DIR and os.path.exists(os.path.join(MODEL_DIR, "u2netp.onnx"))),
    reason="set CUTOUT_MODEL_DIR to a folder with u2netp.onnx to run",
)


def photo() -> bytes:
    im = Image.new("RGB", (800, 1000), (140, 110, 80))
    d = ImageDraw.Draw(im)
    d.polygon([(250, 150), (550, 150), (700, 300), (620, 360), (580, 320), (580, 850), (220, 850), (220, 320), (180, 360), (100, 300)], fill=(40, 70, 170))
    b = io.BytesIO()
    im.save(b, "JPEG")
    return b.getvalue()


@needs_model
def test_tidy_photo_centres_item_on_plain_background():
    out = Image.open(io.BytesIO(cutout.tidy_photo(photo())))
    assert out.size == cutout.OUTPUT_SIZE
    # Corners are the plain background, the centre is the blue item.
    assert out.getpixel((5, 5)) == pytest.approx(cutout.BACKGROUND, abs=6)
    r, g, b = out.getpixel((out.width // 2, out.height // 2))
    assert b > r + 60


def test_unknown_model_name_falls_back_to_default(monkeypatch):
    monkeypatch.setenv("CUTOUT_MODEL", "nope")
    assert cutout._model_name() == cutout.DEFAULT_MODEL
