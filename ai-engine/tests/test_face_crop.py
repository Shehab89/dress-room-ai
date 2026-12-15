import io
from types import SimpleNamespace

from PIL import Image

from core import face_crop, image_synthesis
from core.image_synthesis import build_tryon_instruction


def test_face_box_is_square_padded_and_clamped():
    box = SimpleNamespace(xmin=0.45, ymin=0.05, width=0.1, height=0.08)
    left, top, right, bottom = face_crop.face_box(1000, 1600, box)
    assert left < 450 and right > 550 and top < 10 and bottom > 210
    assert face_crop.face_box(1000, 1600, SimpleNamespace(xmin=0.5, ymin=0.5, width=0.001, height=0.001)) is None


def test_no_face_returns_none_for_blank_image():
    buf = io.BytesIO(); Image.new("RGB", (200, 300), "white").save(buf, format="JPEG")
    assert face_crop.crop_face(buf.getvalue()) is None


def test_face_closeup_shifts_garment_numbers_and_is_sent(monkeypatch):
    text = build_tryon_instruction("white shirt; shoes: black loafers", n_garments=1, has_face=True)
    assert "close-up in image 2" in text and "exactly as in image 3" in text and "Do not beautify" in text
    sent = {}
    monkeypatch.setattr(image_synthesis, "crop_face", lambda b: b"face")
    monkeypatch.setattr(image_synthesis, "_call_image_model", lambda parts, *a, **k: sent.setdefault("parts", parts) and (b"x", "image/png"))
    image_synthesis.generate_virtual_tryon(b"me", "white shirt", [b"shirt"])
    texts = [p["text"] for p in sent["parts"] if "text" in p]
    assert texts[2].startswith("Image 2: close-up") and texts[3].startswith("Image 3: the exact white shirt")
