import json
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from core import item_analysis
from core.item_analysis import analyze_item, build_schema, clean_result

OPTIONS = {
    "types": ["jeans", "t-shirt"],
    "colors": ["blue", "black"],
    "patterns": ["solid", "stripes"],
    "materials": ["denim", "cotton"],
    "brands": ["Levi's", "Zara"],
}


def payload(obj):
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(obj)}]}}]}


def test_schema_limits_answers_to_app_ids():
    schema = build_schema(OPTIONS)
    assert schema["properties"]["type"]["enum"] == ["jeans", "t-shirt"]
    assert schema["properties"]["color"]["enum"] == ["blue", "black"]


def test_clean_result_drops_unknown_values_and_snaps_brand():
    out = clean_result({
        "is_clothing": True, "type": "ballgown", "color": "blue", "pattern": "stripes",
        "material": "unobtainium", "brand": "levi's", "size": " W30 ", "warmth": 7,
        "formality": "x", "long_sleeves": False, "long_length": True, "name": "Blue jeans",
    }, OPTIONS)
    assert out["type"] is None and out["material"] is None
    assert out["color"] == "blue" and out["pattern"] == "stripes"
    assert out["brand"] == "Levi's" and out["size"] == "W30"
    assert out["warmth"] == 3 and out["formality"] == 2


def test_analyze_sends_json_schema_and_photo(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    answer = {"is_clothing": True, "type": "jeans", "color": "blue", "pattern": "solid", "warmth": 2,
              "formality": 1, "long_sleeves": False, "long_length": True, "name": "جينز أزرق", "brand": None}
    with patch.object(item_analysis, "post_gemini", return_value=payload(answer)) as post:
        out = analyze_item(b"JPEG", OPTIONS, "ar")
    model, body, _ = post.call_args.args
    assert model == "gemini-flash-latest"
    assert body["generationConfig"]["responseMimeType"] == "application/json"
    assert "Arabic" in body["contents"][0]["parts"][0]["text"]
    assert out["type"] == "jeans" and out["name"] == "جينز أزرق" and out["brand"] is None


def test_unreadable_answer_is_422(monkeypatch):
    with patch.object(item_analysis, "post_gemini", return_value={"candidates": []}):
        with pytest.raises(HTTPException) as err:
            analyze_item(b"JPEG", OPTIONS)
    assert err.value.status_code == 422


def test_details_schema_and_cleaning():
    options = {**OPTIONS, "details": {"fit": ["skinny", "slim", "wide"], "rise": ["low", "high"], "bogus": ["x"]}}
    props = build_schema(options)["properties"]["details"]["properties"]
    assert props["fit"]["enum"] == ["skinny", "slim", "wide"] and "bogus" not in props
    out = clean_result({"is_clothing": True, "type": "jeans", "color": "blue",
                        "details": {"fit": "slim", "rise": "ultra", "bogus": "x"}}, options)
    assert out["details"] == {"fit": "slim"}


def test_no_details_option_keeps_old_schema():
    assert "details" not in build_schema(OPTIONS)["properties"]
    assert clean_result({"is_clothing": True}, OPTIONS)["details"] == {}
