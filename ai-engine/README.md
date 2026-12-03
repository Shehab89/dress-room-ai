# Dress Room AI Engine

FastAPI service for body-shape analysis (MediaPipe), virtual try-on, reading clothing photos and clothing photo clean-up.

All AI features use `GEMINI_API_KEY`. Models can be changed with `GEMINI_IMAGE_MODEL` (images) and `GEMINI_VISION_MODEL` (reading photos, default `gemini-flash-latest`).

## Run locally

Requires Python 3.11 (the pinned MediaPipe has no wheels for 3.12+).

```bash
cd ai-engine
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env   # fill in GEMINI_API_KEY
uvicorn main:app --reload --port 8000
```

Run the tests with `python -m pytest`.

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/` | | Health check, and whether try-on is configured |
| POST | `/api/biometrics/analyze` | `file` (image) | Shoulder, waist and hip widths and an estimated body shape |
| POST | `/api/tryon/generate` | `file` (image), `garment_prompt` | The generated image |
| POST | `/api/items/analyze` | `file` (image), `options` (JSON of allowed ids: types, colors, patterns, materials, brands), `lang` | `{data: {is_clothing, type, color, pattern, material, brand, size, warmth, formality, long_sleeves, long_length, name}}`. Brand and size only when a label is readable |
| POST | `/api/photos/clean` | `file` (image), optional `description` | A clean product photo of the garment on a white background |

Errors come back as `{"detail": "..."}` with a message that is safe to show users:
400 bad input, 413 image over 10 MB, 422 no person found, 429 engine busy,
503 try-on not configured, 502/504 engine failure or timeout.

For best results, the photo should be full-body, facing the camera, with arms
slightly away from the body.

## Product photos for the demo wardrobe

The sample wardrobe and the shop examples show real-looking product photos
instead of illustrations. Create them once (about 38 images) with
`GEMINI_API_KEY` set:

```bash
cd ai-engine
python -m scripts.make_sample_photos
```

They are saved to `web/public/clothes/` and listed in
`web/src/lib/sample-photos.json`. Commit both. Until then the app shows a
plain colour swatch for those items.
