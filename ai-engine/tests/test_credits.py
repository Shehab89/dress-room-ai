import io
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from core import credits
from main import app

client = TestClient(app)


def jpeg_bytes(size=(40, 80)):
    buffer = io.BytesIO()
    Image.new("RGB", size, "white").save(buffer, format="JPEG")
    return buffer.getvalue()


def rpc_response(value, status=200):
    r = MagicMock()
    r.status_code = status
    r.ok = status < 400
    r.json.return_value = value
    r.text = str(value)
    return r


@pytest.fixture
def limits(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("SUPABASE_KEY", "sb_publishable_x")


def tryon(headers=None):
    return client.post("/api/tryon/generate", data={"garment_prompt": "white shirt"}, headers=headers or {})


def test_no_limits_without_supabase(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    with patch("routes.tryon.generate_virtual_tryon", return_value=(b"img", "image/png")):
        r = tryon()
    assert r.status_code == 200
    assert r.headers["X-Credits-Left"] == "-1"


def test_tryon_needs_sign_in(limits):
    with patch("routes.tryon.generate_virtual_tryon") as gen:
        r = tryon()
    assert r.status_code == 401 and r.json()["detail"] == "sign_in_needed"
    gen.assert_not_called()


def test_tryon_stops_when_no_credit_left(limits):
    with patch.object(credits.requests, "post", return_value=rpc_response(0)), patch("routes.tryon.generate_virtual_tryon") as gen:
        r = tryon({"Authorization": "Bearer t"})
    assert r.status_code == 403 and r.json()["detail"] == "no_credits"
    gen.assert_not_called()


def test_tryon_spends_one_credit(limits):
    calls = []

    def fake_post(url, **kw):
        calls.append(url.rsplit("/", 1)[-1])
        assert kw["headers"]["Authorization"] == "Bearer t"
        return rpc_response(5 if url.endswith("ai_credits_left") else 4)

    with patch.object(credits.requests, "post", side_effect=fake_post), patch("routes.tryon.generate_virtual_tryon", return_value=(b"img", "image/png")):
        r = tryon({"Authorization": "Bearer t"})
    assert r.status_code == 200 and r.headers["X-Credits-Left"] == "4"
    assert calls == ["ai_credits_left", "use_ai_credit"]


def test_failed_tryon_spends_nothing(limits):
    from fastapi import HTTPException

    with patch.object(credits.requests, "post", return_value=rpc_response(5)) as post, \
            patch("routes.tryon.generate_virtual_tryon", side_effect=HTTPException(status_code=502, detail="busy")):
        r = tryon({"Authorization": "Bearer t"})
    assert r.status_code == 502
    assert all(not c.args[0].endswith("use_ai_credit") for c in post.call_args_list)


def test_clean_photo_without_credit_uses_free_cutout(limits):
    with patch.object(credits.requests, "post", return_value=rpc_response(0)), \
            patch("routes.photos.clean_product_photo") as ai, \
            patch("routes.photos.tidy_photo", return_value=b"cut"):
        r = client.post("/api/photos/clean", files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, headers={"Authorization": "Bearer t"})
    assert r.status_code == 200 and r.headers["X-Photo-Method"] == "cutout"
    ai.assert_not_called()
