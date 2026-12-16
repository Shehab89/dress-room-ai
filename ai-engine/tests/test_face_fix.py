import io
from unittest.mock import patch

from PIL import Image

from core import image_synthesis
from core.face_crop import paste_face


def jpeg(size=(300, 400), color="white"):
    b = io.BytesIO()
    Image.new("RGB", size, color).save(b, format="JPEG")
    return b.getvalue()


def test_paste_face_changes_only_the_middle_of_the_box():
    base = Image.new("RGB", (300, 400), "white")
    out = paste_face(base, Image.new("RGB", (50, 50), "black"), (100, 100, 200, 200))
    assert out.size == base.size
    assert out.getpixel((150, 150))[0] < 40  # centre of the face: new
    assert out.getpixel((101, 101)) == (255, 255, 255)  # corner of the box: untouched
    assert out.getpixel((10, 10)) == (255, 255, 255)  # outside: untouched


def test_fix_face_without_face_keeps_picture():
    with patch.object(image_synthesis, "find_face", return_value=None), patch.object(image_synthesis, "_call_image_model") as call:
        assert image_synthesis.fix_face(jpeg(), "image/png", jpeg((64, 64))) == (jpeg(), "image/png")
    call.assert_not_called()


def test_fix_face_redraws_and_blends_back():
    with patch.object(image_synthesis, "find_face", return_value=(100, 50, 200, 150)), \
            patch.object(image_synthesis, "_call_image_model", return_value=(jpeg((1024, 1024), "black"), "image/png")) as call:
        content, media = image_synthesis.fix_face(jpeg(), "image/png", jpeg((64, 64)))
    assert media == "image/jpeg"
    out = Image.open(io.BytesIO(content))
    assert out.size == (300, 400)
    assert out.getpixel((150, 100))[0] < 40
    assert call.call_args.kwargs["aspect_ratio"] == "1:1"


def test_fix_face_failure_keeps_picture():
    with patch.object(image_synthesis, "find_face", return_value=(100, 50, 200, 150)), \
            patch.object(image_synthesis, "_call_image_model", side_effect=RuntimeError("busy")):
        assert image_synthesis.fix_face(jpeg(), "image/png", jpeg((64, 64))) == (jpeg(), "image/png")


def test_tryon_uses_selfie_and_runs_face_fix(monkeypatch):
    monkeypatch.delenv("FACE_FIX", raising=False)
    selfie = jpeg((64, 64), "red")
    with patch.object(image_synthesis, "crop_face") as crop, \
            patch.object(image_synthesis, "_call_image_model", return_value=(b"img", "image/png")) as call, \
            patch.object(image_synthesis, "fix_face", return_value=(b"fixed", "image/jpeg")) as fix:
        out = image_synthesis.generate_virtual_tryon(jpeg(), "white shirt", face_image=selfie)
    crop.assert_not_called()
    assert out == (b"fixed", "image/jpeg")
    assert fix.call_args.args[2] == selfie
    texts = [p.get("text", "") for p in call.call_args.args[0]]
    assert any("Image 2: close-up" in t for t in texts)


def test_face_fix_can_be_turned_off(monkeypatch):
    monkeypatch.setenv("FACE_FIX", "0")
    with patch.object(image_synthesis, "_call_image_model", return_value=(b"img", "image/png")), \
            patch.object(image_synthesis, "fix_face") as fix:
        image_synthesis.generate_virtual_tryon(jpeg(), "white shirt", face_image=jpeg((64, 64)))
    fix.assert_not_called()


def test_feet_box_is_square_inside_the_picture():
    from core.face_crop import feet_box
    box = feet_box(600, 800, [(0.3, 0.9), (0.7, 0.92), (0.32, 0.95), (0.68, 0.96)])
    left, top, right, bottom = box
    assert right - left == bottom - top
    assert left >= 0 and top >= 0 and right <= 600 and bottom <= 800
    assert left <= 0.3 * 600 and right >= 0.7 * 600


def test_fix_shoes_redraws_and_blends_back():
    with patch.object(image_synthesis, "find_feet", return_value=(50, 250, 250, 400)), \
            patch.object(image_synthesis, "_call_image_model", return_value=(jpeg((1024, 1024), "black"), "image/png")) as call:
        content, media = image_synthesis.fix_shoes(jpeg(), "image/png", jpeg((64, 64)))
    out = Image.open(io.BytesIO(content))
    assert media == "image/jpeg" and out.size == (300, 400)
    assert out.getpixel((150, 325))[0] < 40
    assert "exact shoes" in call.call_args.args[0][-2]["text"]


def test_tryon_runs_shoe_fix_only_with_a_shoe_photo(monkeypatch):
    monkeypatch.setenv("FACE_FIX", "0")
    monkeypatch.delenv("SHOE_FIX", raising=False)
    with patch.object(image_synthesis, "crop_face", return_value=None), \
            patch.object(image_synthesis, "_call_image_model", return_value=(b"img", "image/png")), \
            patch.object(image_synthesis, "fix_shoes", return_value=(b"shod", "image/jpeg")) as fix:
        assert image_synthesis.generate_virtual_tryon(jpeg(), "shoes: white boots; jeans", [b"S"])[0] == b"shod"
        assert fix.call_args.args[2] == b"S"
        image_synthesis.generate_virtual_tryon(jpeg(), "jeans; shoes: white boots", [b"J"])
    assert fix.call_count == 1
