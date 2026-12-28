"""Free, on-server photo tidy-up: cut the garment out of a phone photo and place it,
centred, on a clean studio background.

This needs no paid AI service. It runs a small background-removal network
(from the open-source rembg project) with onnxruntime on the CPU. The model file
is downloaded on first use and cached on disk.
"""

import io
import logging
import os
import threading
from pathlib import Path

import numpy as np
import requests
from PIL import Image, ImageFilter

from core.face_crop import release_models
from core.memory import picture_work

logger = logging.getLogger(__name__)

MODEL_URL_BASE = "https://github.com/danielgatis/rembg/releases/download/v0.0.0"

# name -> (input size, mean, std)
MODEL_SPECS = {
    "u2netp": (320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    "silueta": (320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    "isnet-general-use": (1024, (0.5, 0.5, 0.5), (1.0, 1.0, 1.0)),
}
DEFAULT_MODEL = "u2netp"  # small and fast; fits the 512 MB free server

OUTPUT_SIZE = (1024, 1280)  # 4:5, matches the item cards in the app
BACKGROUND = (246, 246, 244)
MAX_INPUT = 1600  # longest side we work at
MARGIN = 0.08  # empty border around the item, as a share of the canvas

_lock = threading.Lock()
_sessions: dict = {}


class CutoutError(Exception):
    pass


def _model_name() -> str:
    name = os.getenv("CUTOUT_MODEL", DEFAULT_MODEL)
    return name if name in MODEL_SPECS else DEFAULT_MODEL


def _model_path(name: str) -> Path:
    folder = Path(os.getenv("CUTOUT_MODEL_DIR", Path.home() / ".cache" / "dress-room"))
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{name}.onnx"
    if not path.exists():
        logger.info("Downloading cut-out model %s", name)
        tmp = path.with_suffix(".part")
        with requests.get(f"{MODEL_URL_BASE}/{name}.onnx", stream=True, timeout=120) as r:
            r.raise_for_status()
            with open(tmp, "wb") as f:
                for chunk in r.iter_content(1 << 20):
                    f.write(chunk)
        tmp.rename(path)
    return path


def _session(name: str):
    with _lock:
        if name not in _sessions:
            import onnxruntime as ort  # imported lazily: only this feature needs it

            opts = ort.SessionOptions()
            opts.intra_op_num_threads = 1
            # Keep memory low: the free server has 512 MB.
            opts.enable_cpu_mem_arena = False
            opts.enable_mem_pattern = False
            opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
            _sessions[name] = ort.InferenceSession(
                str(_model_path(name)), sess_options=opts, providers=["CPUExecutionProvider"]
            )
        return _sessions[name]


def warm_up() -> None:
    """Download and load the model ahead of the first request (best effort)."""
    try:
        _session(_model_name())
    except Exception:
        logger.exception("Could not prepare the cut-out model")


def _mask(img: Image.Image) -> Image.Image:
    name = _model_name()
    size, mean, std = MODEL_SPECS[name]
    session = _session(name)

    x = np.asarray(img.convert("RGB").resize((size, size), Image.LANCZOS), dtype=np.float32)
    x = x / max(float(x.max()), 1e-6)
    x = (x - np.array(mean, dtype=np.float32)) / np.array(std, dtype=np.float32)
    x = x.transpose(2, 0, 1)[None, ...].astype(np.float32)

    out = session.run(None, {session.get_inputs()[0].name: x})[0][0][0]
    lo, hi = float(out.min()), float(out.max())
    out = (out - lo) / max(hi - lo, 1e-6)
    return Image.fromarray((out * 255).astype(np.uint8), "L").resize(img.size, Image.LANCZOS)


def tidy_photo(jpeg: bytes) -> bytes:
    """Return a JPEG of the item alone, centred on a plain light background."""
    with picture_work():
        release_models()
        return _tidy_photo(jpeg)


def _tidy_photo(jpeg: bytes) -> bytes:
    img = Image.open(io.BytesIO(jpeg)).convert("RGB")
    img.thumbnail((MAX_INPUT, MAX_INPUT), Image.LANCZOS)
    mask = _mask(img)

    # Clean the mask: drop faint noise, soften the edge slightly.
    mask = mask.point(lambda v: 0 if v < 40 else (255 if v > 215 else v)).filter(ImageFilter.GaussianBlur(0.8))
    bbox = mask.point(lambda v: 255 if v > 128 else 0).getbbox()
    if not bbox:
        raise CutoutError("No item found in the photo")
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    if w * h < 0.02 * img.width * img.height:
        raise CutoutError("The item is too small in the photo")

    item = img.crop(bbox)
    alpha = mask.crop(bbox)

    cw, ch = OUTPUT_SIZE
    scale = min(cw * (1 - 2 * MARGIN) / w, ch * (1 - 2 * MARGIN) / h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    item = item.resize((nw, nh), Image.LANCZOS)
    alpha = alpha.resize((nw, nh), Image.LANCZOS)
    x, y = (cw - nw) // 2, (ch - nh) // 2

    canvas = Image.new("RGB", OUTPUT_SIZE, BACKGROUND)
    # Soft contact shadow so the item doesn't look pasted on.
    shadow = Image.new("L", OUTPUT_SIZE, 0)
    shadow.paste(alpha.point(lambda v: v * 0.22), (x + 6, y + 14))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    canvas.paste(Image.new("RGB", OUTPUT_SIZE, (60, 60, 60)), (0, 0), shadow)
    canvas.paste(item, (x, y), alpha)

    out = io.BytesIO()
    canvas.save(out, "JPEG", quality=90)
    return out.getvalue()
