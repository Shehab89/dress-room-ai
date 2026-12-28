import base64
from unittest.mock import MagicMock, patch

import pytest
import requests
from fastapi import HTTPException

from core import image_synthesis
from core.image_synthesis import build_tryon_instruction, clean_product_photo, generate_virtual_tryon


def fake_response(status=200, json_body=None):
    r = MagicMock()
    r.status_code = status
    r.ok = 200 <= status < 300
    r.json.return_value = json_body or {}
    r.text = str(json_body)
    return r


@pytest.fixture(autouse=True)
def api_key(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.delenv("GEMINI_IMAGE_MODEL", raising=False)
    monkeypatch.delenv("GEMINI_CLEAN_MODEL", raising=False)
    monkeypatch.delenv("GEMINI_FALLBACK_IMAGE_MODEL", raising=False)
    monkeypatch.delenv("TRYON_IMAGE_SIZE", raising=False)


def image_payload(data=b"IMG", key="inlineData"):
    mime_key = "mimeType" if key == "inlineData" else "mime_type"
    return {"candidates": [{"content": {"parts": [
        {"text": "here you go"},
        {key: {mime_key: "image/png", "data": base64.b64encode(data).decode()}},
    ]}}]}


def test_sends_json_with_key_and_image():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        assert generate_virtual_tryon(b"JPEG", "a navy blazer") == (b"IMG", "image/png")

    url = post.call_args.args[0]
    kwargs = post.call_args.kwargs
    assert url.endswith("/models/gemini-nano-banana-3:generateContent")
    assert kwargs["headers"]["x-goog-api-key"] == "test-key"
    parts = kwargs["json"]["contents"][0]["parts"]
    assert "a navy blazer" in parts[0]["text"]
    images = [base64.b64decode(p["inline_data"]["data"]) for p in parts if "inline_data" in p]
    assert images == [b"JPEG"]


def test_tryon_full_body_with_garment_photos_and_person():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        generate_virtual_tryon(b"ME", "blue jeans; white T-shirt", [b"G1", b"G2"], "woman, about 30, 168 cm")
    body = post.call_args.kwargs["json"]
    parts = body["contents"][0]["parts"]
    text = parts[0]["text"]
    assert "head to both shoes" in text and "never sitting" in text and "exactly as in image 1" in text
    assert "woman, about 30, 168 cm" in text
    assert "blue jeans (exactly as in image 2)" in text and "white T-shirt (exactly as in image 3)" in text
    assert "Never swap them for other shoes" in text and "nothing else" in text
    assert [base64.b64decode(p["inline_data"]["data"]) for p in parts if "inline_data" in p] == [b"ME", b"G1", b"G2"]
    # Each garment image comes right after a label naming it.
    labels = [parts[i - 1]["text"] for i, p in enumerate(parts) if "inline_data" in p]
    assert labels == ["Image 1: the person.", "Image 2: the exact blue jeans to wear.", "Image 3: the exact white T-shirt to wear."]
    # Nano Banana 3 no longer takes a temperature.
    assert "temperature" not in body["generationConfig"]
    assert body["generationConfig"]["imageConfig"] == {"aspectRatio": "3:4", "imageSize": "2K"}


def test_accepts_snake_case_response():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload(key="inline_data"))):
        assert generate_virtual_tryon(b"JPEG", "x")[0] == b"IMG"


def test_model_is_configurable(monkeypatch):
    monkeypatch.setenv("GEMINI_IMAGE_MODEL", "gemini-nano-banana-2.1")
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        generate_virtual_tryon(b"JPEG", "x")
    assert "gemini-nano-banana-2.1:generateContent" in post.call_args.args[0]


def test_missing_key_is_503(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY")
    with pytest.raises(HTTPException) as exc:
        generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 503


def test_no_image_in_response_is_422():
    blocked = {"candidates": [{"finishReason": "IMAGE_SAFETY", "content": {"parts": []}}]}
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=blocked)):
        with pytest.raises(HTTPException) as exc:
            generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 422


def test_retries_once_then_succeeds():
    responses = [fake_response(503), fake_response(json_body=image_payload())]
    with patch.object(image_synthesis.requests, "post", side_effect=responses) as post:
        assert generate_virtual_tryon(b"JPEG", "x")[0] == b"IMG"
    assert post.call_count == 2


def test_rate_limit_is_429():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(429)):
        with pytest.raises(HTTPException) as exc:
            generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 429


def test_no_free_quota_is_402():
    body = {"error": {"message": "Quota exceeded for metric: GenerateRequestsPerDayPerProjectPerModel-FreeTier, limit: 0"}}
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(429, body)):
        with pytest.raises(HTTPException) as exc:
            generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 402
    assert "billing" in exc.value.detail


def test_no_prepaid_credit_is_402():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(402, {"error": {"message": "Your prepayment credits are depleted."}})):
        with pytest.raises(HTTPException) as exc:
            generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 402


def test_timeout_twice_is_504():
    with patch.object(image_synthesis.requests, "post", side_effect=requests.Timeout()):
        with pytest.raises(HTTPException) as exc:
            generate_virtual_tryon(b"JPEG", "x")
    assert exc.value.status_code == 504


def test_clean_photo_sends_photo_and_keeps_colour_instruction():
    from core.image_synthesis import clean_product_photo
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        assert clean_product_photo(b"JPEG", "green T-shirt") == (b"IMG", "image/png")
    parts = post.call_args.kwargs["json"]["contents"][0]["parts"]
    assert "green T-shirt" in parts[0]["text"]
    assert "white background" in parts[0]["text"]
    images = [base64.b64decode(p["inline_data"]["data"]) for p in parts if "inline_data" in p]
    assert images == [b"JPEG"]


def test_product_photo_is_text_only():
    from core.image_synthesis import generate_product_photo
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        generate_product_photo("a yellow puffer jacket")
    parts = post.call_args.kwargs["json"]["contents"][0]["parts"]
    assert len(parts) == 1 and "yellow puffer jacket" in parts[0]["text"]


def test_clean_photo_missing_key_names_feature(monkeypatch):
    from core.image_synthesis import clean_product_photo
    monkeypatch.delenv("GEMINI_API_KEY")
    with pytest.raises(HTTPException) as err:
        clean_product_photo(b"JPEG")
    assert err.value.status_code == 503 and "photo clean-up" in err.value.detail


def test_clean_photo_is_square_and_uses_the_clean_model(monkeypatch):
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload())) as post:
        assert clean_product_photo(b"JPEG", "red top")[0] == b"IMG"
        assert "gemini-nano-banana-3:generateContent" in post.call_args.args[0]
        assert post.call_args.kwargs["json"]["generationConfig"]["imageConfig"] == {"aspectRatio": "1:1"}
        monkeypatch.setenv("GEMINI_CLEAN_MODEL", "gemini-3.1-flash-lite-image")
        clean_product_photo(b"JPEG")
    assert "gemini-3.1-flash-lite-image:generateContent" in post.call_args.args[0]


@pytest.mark.parametrize("make", [lambda: generate_virtual_tryon(b"JPEG", "x"), lambda: clean_product_photo(b"JPEG")])
def test_falls_back_to_the_previous_model_when_the_new_one_refuses(make):
    refused = fake_response(status=400, json_body={"error": "unsupported"})
    ok = fake_response(json_body=image_payload())
    with patch.object(image_synthesis.requests, "post", side_effect=[refused, ok]) as post:
        assert make()[0] == b"IMG"
    assert "gemini-3.1-flash-image:generateContent" in post.call_args.args[0]


def test_older_model_still_gets_a_low_temperature():
    refused = fake_response(status=404, json_body={"error": "model not found"})
    ok = fake_response(json_body=image_payload())
    with patch.object(image_synthesis.requests, "post", side_effect=[refused, ok]) as post:
        generate_virtual_tryon(b"JPEG", "x")
    assert post.call_args.kwargs["json"]["generationConfig"]["temperature"] == 0.25


def test_no_credit_does_not_try_the_fallback_model():
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(402)) as post:
        with pytest.raises(HTTPException):
            clean_product_photo(b"JPEG")
    assert post.call_count == 1


def test_interim_thinking_images_are_skipped():
    payload = image_payload(b"FINAL")
    draft = {"thought": True, "inlineData": {"mimeType": "image/png", "data": base64.b64encode(b"DRAFT").decode()}}
    payload["candidates"][0]["content"]["parts"].insert(0, draft)
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=payload)):
        assert clean_product_photo(b"JPEG")[0] == b"FINAL"


def test_tryon_png_is_sent_to_the_phone_as_jpeg():
    import io
    from PIL import Image
    buffer = io.BytesIO()
    Image.new("RGB", (60, 80), "white").save(buffer, format="PNG")
    with patch.object(image_synthesis.requests, "post", return_value=fake_response(json_body=image_payload(buffer.getvalue()))):
        content, media_type = generate_virtual_tryon(b"JPEG", "x")
    assert media_type == "image/jpeg" and Image.open(io.BytesIO(content)).format == "JPEG"


def test_tryon_pose_follows_gender_and_keeps_the_body():
    women = build_tryon_instruction("black dress", "woman", 0, "women")
    men = build_tryon_instruction("navy suit", "man", 0, "men")
    assert "feminine fashion-model pose" in women and "masculine" not in women
    assert "masculine stance" in men and "feminine" not in men
    assert "shoulder width" in men and "Never slim them down" in men
    assert "image 1 wins" in men and "never a wide or straddled stance" in men and "professional stylist" in men


def test_poses_keep_feet_visible():
    from core.image_synthesis import POSES
    banned = ("mid-stride", "ankles crossed", "crossed over", "leaning")
    assert not any(b in p for poses in POSES.values() for p in poses for b in banned)


def test_mannequin_pose_follows_gender():
    women = build_tryon_instruction("black dress", "woman", 0, "women", mannequin=True)
    assert "feminine fashion-model pose" in women


def test_shoes_get_their_own_rule_with_photo():
    from core.image_synthesis import build_tryon_instruction
    text = build_tryon_instruction("shoes: white leather sneakers; navy jeans", n_garments=1)
    assert "FEET: the only footwear is the white leather sneakers shown in image 2" in text
    assert "shoes:" not in text
    assert "- white leather sneakers (exactly as in image 2)" in text


def test_shoes_without_photo_stay_plain():
    from core.image_synthesis import build_tryon_instruction
    text = build_tryon_instruction("navy jeans; shoes: black loafers", n_garments=0)
    assert "plain pair of black loafers" in text
    assert "no extra logos" in text


def test_no_shoes_no_feet_rule():
    from core.image_synthesis import build_tryon_instruction
    assert "FEET" not in build_tryon_instruction("red dress")


def test_tryon_shots_vary_by_variant():
    from core.image_synthesis import SETTINGS, shot_for
    shots = {shot_for(v, "women") for v in range(8)}
    assert len(shots) == 8
    a = build_tryon_instruction("black dress", "", 0, "women", 0)
    b = build_tryon_instruction("black dress", "", 0, "women", 1)
    assert a != b and SETTINGS[0] in a and SETTINGS[3] in b
    assert "Whole body visible" in b


def test_mannequin_mode_has_no_person_photo():
    from unittest.mock import patch
    from core import image_synthesis
    with patch.object(image_synthesis, "_call_image_model", return_value=(b"x", "image/png")) as call:
        image_synthesis.generate_virtual_tryon(None, "shoes: white sneakers; navy jeans", [b"S"], "man, 180 cm, heavy-set", "men")
    parts = call.call_args.args[0]
    text = parts[0]["text"]
    assert "featureless head" in text and "Never make it slimmer" in text
    assert "Image 1 is the person" not in text
    assert "FEET: the only footwear is the white sneakers shown in image 1" in text
    assert parts[1]["text"].startswith("Image 1: the exact white sneakers")
