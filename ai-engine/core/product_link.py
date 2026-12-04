"""Read a product page link (Zara, Namshi, H&M…) and get its photo, name and brand.

Used for quick wardrobe entry: paste the link of something you bought instead of
photographing it. Only public web addresses are fetched (no private or local
networks), with small size and time limits.
"""

from __future__ import annotations

import html
import ipaddress
import re
import socket
from urllib.parse import urljoin, urlparse

import requests
from fastapi import HTTPException

TIMEOUT = 10
MAX_PAGE_BYTES = 3 * 1024 * 1024
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_REDIRECTS = 3
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
    "Accept-Language": "en,ar;q=0.8",
}


def _check_public(url: str) -> None:
    """Refuse anything that isn't a public http(s) address."""
    parts = urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise HTTPException(status_code=400, detail="Please paste a full web link (https://…).")
    try:
        infos = socket.getaddrinfo(parts.hostname, parts.port or (443 if parts.scheme == "https" else 80))
    except socket.gaierror:
        raise HTTPException(status_code=400, detail="That link's website could not be found.")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if not ip.is_global:
            raise HTTPException(status_code=400, detail="That link can't be opened.")


def _get(url: str, limit: int) -> tuple[bytes, str, str]:
    """GET with redirects checked one by one. Returns body, content type and final URL."""
    for _ in range(MAX_REDIRECTS + 1):
        _check_public(url)
        try:
            r = requests.get(url, headers=HEADERS, timeout=TIMEOUT, allow_redirects=False, stream=True)
        except requests.RequestException:
            raise HTTPException(status_code=502, detail="The store's website didn't answer. Try again or add a photo.")
        if r.is_redirect and r.headers.get("location"):
            url = urljoin(url, r.headers["location"])
            r.close()
            continue
        if r.status_code >= 400:
            r.close()
            raise HTTPException(status_code=422, detail="The store didn't let us read that page. Add a photo instead.")
        body = b""
        for chunk in r.iter_content(64 * 1024):
            body += chunk
            if len(body) > limit:
                r.close()
                raise HTTPException(status_code=413, detail="That page is too large to read.")
        return body, r.headers.get("content-type", ""), url
    raise HTTPException(status_code=422, detail="That link redirects too many times.")


def _meta(page: str, *names: str) -> str | None:
    for name in names:
        for pattern in (
            rf'<meta[^>]+(?:property|name|itemprop)=["\']{re.escape(name)}["\'][^>]*content=["\']([^"\']+)',
            rf'<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name|itemprop)=["\']{re.escape(name)}["\']',
        ):
            m = re.search(pattern, page, re.I)
            if m and m.group(1).strip():
                return html.unescape(m.group(1).strip())
    return None


def parse_product_page(page: str, base_url: str) -> dict:
    """The product's image URL, name and brand from a page's Open Graph / schema.org tags."""
    image = _meta(page, "og:image:secure_url", "og:image", "twitter:image", "image")
    if not image:
        m = re.search(r'"image"\s*:\s*\[?\s*"([^"]+)"', page)
        image = m.group(1) if m else None
    title = _meta(page, "og:title", "twitter:title")
    if not title:
        m = re.search(r"<title[^>]*>([^<]+)</title>", page, re.I)
        title = html.unescape(m.group(1).strip()) if m else None
    brand = _meta(page, "product:brand", "og:brand", "brand")
    if not brand:
        m = re.search(r'"brand"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"', page)
        brand = m.group(1) if m else _meta(page, "og:site_name")
    if title and brand and title.lower().endswith(brand.lower()):
        title = title[: -len(brand)].rstrip(" |-–—:")
    return {
        "image_url": urljoin(base_url, image) if image else None,
        "title": (title or "")[:80] or None,
        "brand": (brand or "")[:40] or None,
    }


def fetch_product(url: str) -> tuple[dict, bytes]:
    """The parsed product details and its photo bytes."""
    body, ctype, final = _get(url.strip(), MAX_PAGE_BYTES)
    if ctype.startswith("image/"):
        return {"image_url": final, "title": None, "brand": None}, body
    info = parse_product_page(body.decode("utf-8", errors="replace"), final)
    if not info["image_url"]:
        raise HTTPException(status_code=422, detail="No product photo on that page. Add a photo instead.")
    image, ictype, _ = _get(info["image_url"], MAX_IMAGE_BYTES)
    if not ictype.startswith("image/"):
        raise HTTPException(status_code=422, detail="No product photo on that page. Add a photo instead.")
    return info, image
