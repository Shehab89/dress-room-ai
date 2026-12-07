"""Per-user limit on paid AI pictures while the app is being tested.

The web app sends the user's Supabase access token as "Authorization: Bearer ...".
Their remaining credit lives in Supabase (functions ai_credits_left / use_ai_credit),
called with the user's own token so each person can only spend their own credit.
Without SUPABASE_URL and SUPABASE_KEY (local development) there is no limit.
"""

import logging
import os

import requests
from fastapi import HTTPException

logger = logging.getLogger(__name__)

TIMEOUT = 10


def _config() -> tuple[str, str] | None:
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_KEY", "")
    return (url, key) if url and key else None


def limits_on() -> bool:
    return _config() is not None


def token_from(authorization: str | None) -> str | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization[7:].strip()
    return token or None


def _rpc(name: str, token: str) -> requests.Response:
    url, key = _config()  # type: ignore[misc]
    return requests.post(
        f"{url}/rest/v1/rpc/{name}",
        headers={"apikey": key, "Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json={},
        timeout=TIMEOUT,
    )


def credits_left(token: str | None) -> int:
    """Pictures left: -1 unlimited, 0 none (or not signed in). Raises 401 for a bad token."""
    if not limits_on():
        return -1
    if not token:
        return 0
    try:
        response = _rpc("ai_credits_left", token)
    except requests.RequestException:
        logger.exception("Couldn't reach Supabase to check credits")
        raise HTTPException(status_code=503, detail="Couldn't check your AI credit. Please try again.")
    if response.status_code == 401:
        raise HTTPException(status_code=401, detail="sign_in_needed")
    if not response.ok:
        logger.warning("Credit check failed: %s %s", response.status_code, response.text[:300])
        raise HTTPException(status_code=503, detail="Couldn't check your AI credit. Please try again.")
    return int(response.json())


def require_credit(token: str | None) -> None:
    """Stop before spending money when the user can't make another picture."""
    if not limits_on():
        return
    if not token:
        raise HTTPException(status_code=401, detail="sign_in_needed")
    if credits_left(token) == 0:
        raise HTTPException(status_code=403, detail="no_credits")


def spend_credit(token: str | None) -> int:
    """Count one picture after it was made. Returns what's left (-1 unlimited)."""
    if not limits_on() or not token:
        return -1
    try:
        response = _rpc("use_ai_credit", token)
        if response.ok:
            return int(response.json())
        logger.warning("Couldn't count credit: %s %s", response.status_code, response.text[:300])
    except requests.RequestException:
        logger.exception("Couldn't reach Supabase to count credit")
    return 0
