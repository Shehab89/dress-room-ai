import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.memory import limit_arenas
from routes import biometrics, items, photos, tryon

load_dotenv()
limit_arenas()
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))

app = FastAPI(
    title="Dress Room AI Engine",
    description="Backend engine for biometric analysis and image synthesis",
    version="1.1.0",
)

# Comma-separated list of front-end origins allowed to call this API.
allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", os.getenv("NEXT_PUBLIC_APP_URL", "http://localhost:3000")).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    expose_headers=["X-Photo-Method", "X-Credits-Left"],
)

app.include_router(biometrics.router)
app.include_router(tryon.router)
app.include_router(photos.router)
app.include_router(items.router)


@app.get("/")
async def root():
    """Health check."""
    return {
        "status": "online",
        "message": "Dress Room AI Engine is running",
        "tryon_configured": bool(os.getenv("GEMINI_API_KEY")),
        "photo_cleanup_configured": bool(os.getenv("GEMINI_API_KEY")),
    }
