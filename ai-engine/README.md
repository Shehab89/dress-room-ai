# Dress Room AI Engine

FastAPI service for body-shape analysis (MediaPipe) and virtual try-on.

## Run locally

Requires Python 3.11 (the pinned MediaPipe has no wheels for 3.12+).

```bash
cd ai-engine
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # fill in NANO_BANANA_API_URL
uvicorn main:app --reload --port 8000
```

Run the tests with `python -m pytest`.

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/` | | Health check, and whether try-on is configured |
| POST | `/api/biometrics/analyze` | `file` (image) | Shoulder, waist and hip widths and an estimated body shape |
| POST | `/api/tryon/generate` | `file` (image), `garment_prompt` | The generated image |

Errors come back as `{"detail": "..."}` with a message that is safe to show users:
400 bad input, 413 image over 10 MB, 422 no person found, 429 engine busy,
503 try-on not configured, 502/504 engine failure or timeout.

For best results, the photo should be full-body, facing the camera, with arms
slightly away from the body.
