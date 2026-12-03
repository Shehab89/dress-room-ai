import io
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from PIL import Image

from main import app

client = TestClient(app)


def jpeg_bytes(size=(40, 80)):
    buffer = io.BytesIO()
    Image.new("RGB", size, "white").save(buffer, format="JPEG")
    return buffer.getvalue()


def test_health():
    assert client.get("/").json()["status"] == "online"


def test_analyze_rejects_non_image():
    r = client.post("/api/biometrics/analyze", files={"file": ("a.txt", b"hi", "text/plain")})
    assert r.status_code == 400


def test_analyze_rejects_corrupt_image():
    r = client.post("/api/biometrics/analyze", files={"file": ("a.jpg", b"not an image", "image/jpeg")})
    assert r.status_code == 400


def test_analyze_rejects_oversized_upload():
    big = b"0" * (10 * 1024 * 1024 + 1)
    r = client.post("/api/biometrics/analyze", files={"file": ("a.jpg", big, "image/jpeg")})
    assert r.status_code == 413


def test_analyze_no_person_is_422_not_500():
    with patch("routes.biometrics.extract_body_metrics", return_value={"error": "No person detected."}):
        r = client.post("/api/biometrics/analyze", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 422
    assert r.json()["detail"] == "No person detected."


def test_analyze_success():
    metrics = {"estimated_body_shape": "Pear"}
    with patch("routes.biometrics.extract_body_metrics", return_value=metrics):
        r = client.post("/api/biometrics/analyze", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 200
    assert r.json()["data"] == metrics


def test_tryon_requires_prompt():
    r = client.post(
        "/api/tryon/generate",
        files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
        data={"garment_prompt": "   "},
    )
    assert r.status_code == 400


def test_tryon_returns_engine_media_type():
    with patch("routes.tryon.generate_virtual_tryon", return_value=(b"PNGDATA", "image/png")):
        r = client.post(
            "/api/tryon/generate",
            files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
            data={"garment_prompt": "navy blazer"},
        )
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/png"
    assert r.content == b"PNGDATA"


def test_tryon_passes_garment_photos_and_person():
    with patch("routes.tryon.generate_virtual_tryon", return_value=(b"IMG", "image/png")) as gen:
        r = client.post(
            "/api/tryon/generate",
            files=[
                ("file", ("me.jpg", jpeg_bytes(), "image/jpeg")),
                ("garments", ("g1.jpg", jpeg_bytes(), "image/jpeg")),
                ("garments", ("g2.jpg", jpeg_bytes(), "image/jpeg")),
            ],
            data={"garment_prompt": "jeans; tee", "person": "man, about 40"},
        )
    assert r.status_code == 200
    args = gen.call_args.args
    assert len(args[2]) == 2 and args[3] == "man, about 40"


def test_tryon_not_configured_is_503(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.post(
        "/api/tryon/generate",
        files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
        data={"garment_prompt": "navy blazer"},
    )
    assert r.status_code == 503


def test_clean_photo_returns_image_and_passes_description():
    with patch("routes.photos.clean_product_photo", return_value=(b"PNGDATA", "image/png")) as clean:
        r = client.post(
            "/api/photos/clean",
            files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
            data={"description": " green T-shirt "},
        )
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/png"
    assert clean.call_args.args[1] == "green T-shirt"


def test_clean_photo_without_ai_uses_cutout(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with patch("routes.photos.tidy_photo", return_value=b"CUT") as tidy:
        r = client.post("/api/photos/clean", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 200
    assert r.content == b"CUT"
    assert r.headers["x-photo-method"] == "cutout"
    tidy.assert_called_once()


def test_clean_photo_falls_back_when_billing_needed():
    from fastapi import HTTPException
    err = HTTPException(status_code=402, detail="needs billing")
    with patch("routes.photos.clean_product_photo", side_effect=err), patch("routes.photos.tidy_photo", return_value=b"CUT"):
        r = client.post("/api/photos/clean", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 200
    assert r.headers["x-photo-method"] == "cutout"


def test_clean_photo_cutout_finds_nothing_is_422(monkeypatch):
    from core.cutout import CutoutError
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with patch("routes.photos.tidy_photo", side_effect=CutoutError("none")):
        r = client.post("/api/photos/clean", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 422


def test_clean_photo_ai_safety_block_is_not_hidden():
    from fastapi import HTTPException
    with patch("routes.photos.clean_product_photo", side_effect=HTTPException(status_code=422, detail="x")):
        r = client.post("/api/photos/clean", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")})
    assert r.status_code == 422


def test_clean_photo_rejects_non_image():
    r = client.post("/api/photos/clean", files={"file": ("a.txt", b"hi", "text/plain")})
    assert r.status_code == 400


def test_items_analyze_validates_options():
    r = client.post("/api/items/analyze", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"options": "nope"})
    assert r.status_code == 400
    r = client.post("/api/items/analyze", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"options": "{}"})
    assert r.status_code == 400


def test_items_analyze_returns_data():
    result = {"type": "jeans"}
    with patch("routes.items.analyze_item", return_value=result) as analyze:
        r = client.post(
            "/api/items/analyze",
            files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
            data={"options": '{"types": ["jeans"], "colors": ["blue"]}', "lang": "ar"},
        )
    assert r.status_code == 200 and r.json()["data"] == result
    assert analyze.call_args.args[2] == "ar"


def test_items_analyze_not_configured_is_503(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.post(
        "/api/items/analyze",
        files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")},
        data={"options": '{"types": ["jeans"], "colors": ["blue"]}'},
    )
    assert r.status_code == 503
