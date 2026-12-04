import pytest
from fastapi import HTTPException

from core.product_link import _check_public, parse_product_page


def test_parses_open_graph():
    page = """<html><head><title>x</title>
    <meta property="og:title" content="Wool coat | Zara">
    <meta property="og:image" content="/img/coat.jpg">
    <meta property="product:brand" content="Zara"></head></html>"""
    info = parse_product_page(page, "https://www.zara.com/nl/en/coat-p1.html")
    assert info == {"image_url": "https://www.zara.com/img/coat.jpg", "title": "Wool coat", "brand": "Zara"}


def test_parses_json_ld_fallback():
    page = '<title>Black abaya</title><script>{"image":["https://cdn.x/a.jpg"],"brand":{"@type":"Brand","name":"Bouguessa"}}</script>'
    info = parse_product_page(page, "https://shop.example/a")
    assert info["image_url"] == "https://cdn.x/a.jpg"
    assert info["brand"] == "Bouguessa"
    assert info["title"] == "Black abaya"


@pytest.mark.parametrize("url", ["file:///etc/passwd", "http://127.0.0.1/", "http://localhost:8000/", "ftp://example.com/x"])
def test_refuses_private_or_odd_links(url):
    with pytest.raises(HTTPException):
        _check_public(url)
