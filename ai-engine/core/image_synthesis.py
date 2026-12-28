import base64
import io
import logging
import os
import time

import requests
from dotenv import load_dotenv
from fastapi import HTTPException
from PIL import Image

from core.face_crop import crop_face, find_face, find_feet, paste_face
from core.memory import picture_work

# ==========================================
# Nano Banana 3 (Gemini image model) integration
# ==========================================
# Calls the Gemini API's generateContent endpoint with the user's photo and an
# editing instruction, and returns the edited image.
# Docs: https://ai.google.dev/gemini-api/docs/image-generation
load_dotenv()

logger = logging.getLogger(__name__)

GEMINI_API_BASE = os.getenv("GEMINI_API_BASE", "https://generativelanguage.googleapis.com/v1beta")
DEFAULT_IMAGE_MODEL = "gemini-nano-banana-3"  # "Nano Banana 3"
DEFAULT_CLEAN_MODEL = "gemini-nano-banana-3"
# Used when the main model refuses the request or is down, so people still get a picture.
DEFAULT_FALLBACK_MODEL = "gemini-3.1-flash-image"  # "Nano Banana 2"
# The full-length shot is drawn at 2K: the face and shoes are small in it, and at 1K the
# detail redrawn by the face and shoe passes was lost when pasted back.
DEFAULT_TRYON_SIZE = "2K"
TIMEOUT_SECONDS = float(os.getenv("TRYON_TIMEOUT_SECONDS", "90"))
# One retry for transient failures (timeouts, connection resets, 500/502/503/504).
MAX_ATTEMPTS = 2
RETRYABLE_STATUS = {500, 502, 503, 504}


# Lookbook shots: each try-on picks one pose and one setting, so the pictures vary
# like a real fashion shoot instead of the same studio photo every time.
# Poses stay simple and camera-facing with both feet visible: dramatic poses (walking,
# leaning, crossed ankles, turned away) made the model redraw the body and invent shoes.
POSES = {
    "women": [
        "in an elegant feminine fashion-model pose: weight on one leg, hips slightly angled, one hand relaxed at the hip, "
        "shoulders back, graceful and confident, facing the camera",
        "standing with one foot slightly forward, body turned a little to the side, head and face turned fully to the camera",
        "standing tall with one hand touching her hair or collar, the other relaxed, chin slightly raised, editorial look",
        "standing with hands loosely clasped in front, gentle smile, looking straight at the camera",
    ],
    "men": [
        "in a relaxed, confident masculine stance: feet about hip-width apart, shoulders squared, one hand in a pocket, facing the camera",
        "standing with body turned slightly to the side, adjusting a cuff or watch, face turned fully to the camera",
        "standing with both hands in pockets, weight on one leg, looking straight at the camera, street-style",
        "standing straight with arms crossed loosely, a calm half smile, strong but approachable",
    ],
    "": [
        "in a relaxed, confident fashion-model pose, facing the camera",
        "standing with body turned slightly to the side, face turned fully to the camera",
        "standing straight with arms relaxed, looking at the camera",
    ],
}

SETTINGS = [
    "a plain light-grey studio backdrop with soft, flattering studio light",
    "a stylish city street with softly blurred shop fronts, natural daylight",
    "minimal modern architecture with clean concrete and glass, soft daylight",
    "a café terrace with warm tones, blurred in the background",
    "a green park path with trees softly out of focus, gentle daylight",
    "a bright, minimal interior with a large window and natural light",
    "a rooftop at golden hour with warm, low sunlight and a soft city skyline",
    "a warm beige studio backdrop with a soft shadow, editorial lighting",
]


def shot_for(variant: int, gender: str = "") -> tuple[str, str]:
    """The pose and setting for one picture. Different variants give different shots."""
    poses = POSES.get(gender, POSES[""])
    v = abs(variant)
    # Walk poses and settings at different steps so neighbouring variants differ in both.
    return poses[v % len(poses)], SETTINGS[(v * 3) % len(SETTINGS)]


def _split_outfit(garment_prompt: str) -> list[str]:
    return [p.strip() for p in garment_prompt.split(";") if p.strip()]


SHOES_TAG = "shoes:"


def _is_shoes(piece: str) -> bool:
    return piece.lower().startswith(SHOES_TAG)


def _plain(piece: str) -> str:
    """The piece without its role tag, as it should read in a sentence."""
    return piece[len(SHOES_TAG):].strip() if _is_shoes(piece) else piece


def _feet_rule(pieces: list[str], n_garments: int, first: int = 2) -> str:
    """A rule just for the feet: image models copy clothes well but often invent shoes."""
    for i, piece in enumerate(pieces):
        if not _is_shoes(piece):
            continue
        shoe = _plain(piece)
        if i < n_garments:
            return (
                f"- FEET: the only footwear is the {shoe} shown in image {i + first}. Both feet wear that exact pair: "
                "same colour, shape, toe, sole colour and thickness, laces or straps, heel height and logo placement. "
                "Before finishing, compare the shoes with that image and fix any difference. Both shoes fully visible.\n"
            )
        return (
            f"- FEET: the only footwear is a plain pair of {shoe}, exactly that colour and type, with no extra "
            "logos, stripes, colours or decorations. Both shoes fully visible.\n"
        )
    return ""


def build_tryon_instruction(
    garment_prompt: str, person: str = "", n_garments: int = 0, gender: str = "", variant: int = 0,
    mannequin: bool = False,
    has_face: bool = False,
) -> str:
    """Instruction for a full-length, standing "model shot" of the user in the outfit.

    The first image is the user. Any further images are photos of the user's own
    garments, in the same order as the first pieces listed in `garment_prompt`
    (pieces separated by ";"). Each garment image is sent right after a label
    naming it, so the model can't mix them up.

    With `mannequin`, there is no photo of the user: the outfit is shown on a
    faceless mannequin with their body shape, for people who'd rather not share
    a photo. The garment images then start at image 1.
    """
    first = 1 if mannequin else 2
    if has_face and not mannequin:
        first = 3
    pieces = _split_outfit(garment_prompt)
    listed = "\n".join(
        f"- {_plain(piece)}" + (f" (exactly as in image {i + first})" if i < n_garments else "")
        for i, piece in enumerate(pieces)
    )
    feet = _feet_rule(pieces, n_garments, first)
    pose, setting = shot_for(variant, gender)
    copy_rules = (
        "Strict rules:\n"
        "- Every piece that has a reference image must be copied from that image: the same colour, "
        "shade, pattern, print, logo, stitching, buttons, fabric, sole and cut. Do not redesign, "
        "restyle or 'improve' anything.\n"
        + feet +
        "- Do not add any garment, layer, bag, belt, hat, jewellery or accessory that is not listed.\n"
    )
    if mannequin:
        build = f" Its body: {person}." if person else ""
        return (
            "Fashion lookbook photo of an outfit on a mannequin." + build + "\n"
            "The mannequin is a realistic, full-size fashion mannequin with a smooth, matte, featureless head "
            "(no face, no eyes, no hair) and natural, realistic body proportions that match the body described, "
            "including weight, belly, hips, shoulder width and height. Never make it slimmer or taller.\n"
            f"It wears exactly these {len(pieces)} pieces, and nothing else:\n{listed}\n"
            + copy_rules +
            "- Each garment fits the way it would on that body and in its stated fit, with realistic drape.\n"
            f"Photo: the mannequin standing {pose.split(',')[0]}. Setting: {setting}. Whole figure visible from "
            "head to shoes, never cropped. Polished, professional quality, sharp focus, photorealistic, "
            "no text or watermark. Portrait 3:4 framing."
        )
    who = f" About the person: {person}. If this description and image 1 ever disagree, image 1 wins." if person else ""
    return (
        "Virtual try-on fashion photo. Image 1 is the person to dress." + who + "\n"
        "Photograph this exact person again in a new pose, new clothes and a new setting. Their face, hair and "
        "body stay exactly as in image 1.\n"
        f"Dress them in exactly these {len(pieces)} pieces, and nothing else:\n{listed}\n"
        + copy_rules +
        "- The shoes must be exactly the listed shoes. Never swap them for other shoes, and never keep "
        "the shoes, socks or clothes the person wears in image 1.\n"
        f"- Pose: the same person {pose}. A natural, comfortable pose a real person would hold: feet no wider "
        "than the hips, never a wide or straddled stance, knees relaxed, both feet flat and fully visible on the "
        "ground.\n"
        "- Styling: dressed neatly, as by a professional stylist: collar and lapels lie flat, the coat or jacket "
        "sits straight and evenly on both shoulders, buttons line up, shirt tucked or untucked as that item is "
        "worn, trouser hems rest cleanly on the shoes, nothing twisted, bunched, wrinkled or hanging crooked.\n"
        "- Body: keep their real body exactly as in image 1. Same weight, belly, hips, chest, arm and leg thickness, "
        "shoulder width, height and leg length. If they are heavy-set, short, tall, broad or slim, it stays that "
        "way. Never slim them down, lengthen their legs, add muscle or change their proportions. The clothes adapt "
        "to the body, not the body to the clothes: each garment fits the way it would at their size and in its "
        "stated fit (slim, regular or loose), with realistic drape, sleeve and hem length.\n"
        "- Identity: the result must be unmistakably the same person as in image 1"
        + (" and the face close-up in image 2" if has_face else "") + ". Keep their face pixel-faithful: face "
        "shape, eyes, eyebrows, nose, lips, jaw, beard or moustache, skin tone, marks, glasses, hair or head "
        "covering and age. Do not beautify, slim, smooth, de-age or restyle the face or hair.\n"
        f"Background: {setting}, with lighting on the person matched to it but no change to their features. "
        "Whole body visible from the top of the head to both shoes, never sitting, never cropped. Garments steamed and crease-free. "
        "Photorealistic, sharp focus on the person, no text or watermark. Portrait 3:4 framing."
    )


def _extract_image(payload: dict) -> tuple[bytes, str] | None:
    """The first finished image. Thinking models may also return interim drafts, marked "thought"."""
    for candidate in payload.get("candidates") or []:
        for part in (candidate.get("content") or {}).get("parts") or []:
            if part.get("thought"):
                continue
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                mime = inline.get("mimeType") or inline.get("mime_type") or "image/png"
                return base64.b64decode(inline["data"]), mime
    return None


def build_clean_photo_instruction(description: str = "") -> str:
    detail = f" The item is: {description}." if description else ""
    return (
        "Turn this phone photo of a clothing item into a clean e-commerce product photo."
        f"{detail} Show only the garment, centred, laid flat or on an invisible mannequin, "
        "on a plain pure white background with soft even studio light and a faint natural shadow. "
        "Keep the exact colour, pattern, fabric texture, buttons, logos and proportions of the "
        "real item. Do not add or remove details, do not change the colour, and remove any "
        "hands, hangers, people, room or clutter. Square framing."
    )


def build_product_photo_prompt(description: str) -> str:
    return (
        f"Realistic e-commerce product photo of {description}. Only the garment, centred, "
        "laid flat or on an invisible mannequin, on a plain pure white background, soft even "
        "studio lighting, faint natural shadow, crisp fabric texture, no model, no text, no logo. "
        "Square framing."
    )


def _needs_billing(body: str) -> bool:
    """True when Google refuses because this model has no free-tier quota at all."""
    return "FreeTier" in body and "limit: 0" in body


def post_gemini(model: str, body: dict, what: str) -> dict:
    """POST a generateContent request with retries and return the JSON payload.

    `what` names the feature in user-facing error messages, e.g. "try-on engine".
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail=f"The {what} is not configured on the server.")

    url = f"{GEMINI_API_BASE}/models/{model}:generateContent"
    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}

    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            response = requests.post(url, json=body, headers=headers, timeout=TIMEOUT_SECONDS)
        except (requests.Timeout, requests.ConnectionError) as exc:
            last_error = exc
            logger.warning("Gemini request failed (attempt %d): %s", attempt, exc)
            continue

        if response.status_code in RETRYABLE_STATUS and attempt < MAX_ATTEMPTS:
            logger.warning("Gemini returned %d, retrying", response.status_code)
            continue

        if response.status_code == 402 or (response.status_code == 429 and _needs_billing(response.text)):
            logger.warning("Gemini needs billing or credits for %s: %s", model, response.text[:300])
            raise HTTPException(
                status_code=402,
                detail=f"The {what} needs billing turned on for the Google AI account.",
            )
        if response.status_code == 429:
            if _needs_billing(response.text):
                logger.warning("Gemini quota is 0 on the free tier for %s", model)
                raise HTTPException(
                    status_code=402,
                    detail=f"The {what} needs billing turned on for the Google AI account.",
                )
            raise HTTPException(status_code=429, detail=f"The {what} is busy. Please try again in a minute.")
        if not response.ok:
            logger.error("Gemini error %d: %s", response.status_code, response.text[:500])
            raise HTTPException(status_code=502, detail=f"The {what} could not process this photo.")

        try:
            return response.json()
        except ValueError:
            logger.error("Gemini returned non-JSON response")
            raise HTTPException(status_code=502, detail=f"The {what} returned an unexpected response.")

    if isinstance(last_error, requests.Timeout):
        raise HTTPException(status_code=504, detail=f"The {what} took too long. Please try again.")
    raise HTTPException(status_code=502, detail=f"Could not reach the {what}.")


def _takes_temperature(model: str) -> bool:
    """Google deprecated temperature from Nano Banana 3 on; older models still use it."""
    return "nano-banana-3" not in model


def _call_image_model(
    parts: list[dict],
    what: str,
    aspect_ratio: str | None = None,
    temperature: float | None = None,
    model: str | None = None,
    image_size: str | None = None,
) -> tuple[bytes, str]:
    """Send parts to the Gemini image model and return the first image it answers with.

    If the model rejects the request or stays down (502), the previous model gets one go.
    """
    model = model or os.getenv("GEMINI_IMAGE_MODEL", DEFAULT_IMAGE_MODEL)
    fallback = os.getenv("GEMINI_FALLBACK_IMAGE_MODEL", DEFAULT_FALLBACK_MODEL)

    def ask(name: str) -> dict:
        config: dict = {"responseModalities": ["IMAGE"]}
        image_config = {}
        if aspect_ratio:
            image_config["aspectRatio"] = aspect_ratio
        if image_size:
            image_config["imageSize"] = image_size
        if image_config:
            config["imageConfig"] = image_config
        if temperature is not None and _takes_temperature(name):
            config["temperature"] = temperature
        return post_gemini(name, {"contents": [{"parts": parts}], "generationConfig": config}, what)

    started = time.monotonic()
    try:
        payload = ask(model)
    except HTTPException as exc:
        if exc.status_code != 502 or not fallback or fallback == model:
            raise
        logger.warning("Image model %s failed; using %s", model, fallback)
        model = fallback
        payload = ask(model)
    image = _extract_image(payload)
    if image is None:
        # Usually a safety block: the model answers without an image.
        reasons = [c.get("finishReason") for c in payload.get("candidates") or []]
        block = (payload.get("promptFeedback") or {}).get("blockReason")
        logger.warning("No image in response (finishReason=%s, blockReason=%s)", reasons, block)
        raise HTTPException(
            status_code=422,
            detail=f"The {what} couldn't create an image from this photo. Try a different photo.",
        )
    logger.info("%s image from %s in %.1f s", image_size or "1K", model, time.monotonic() - started)
    return image


def image_part(jpeg: bytes) -> dict:
    return {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(jpeg).decode("ascii")}}


def generate_virtual_tryon(
    user_image_bytes: bytes | None,
    garment_prompt: str,
    garment_images: list[bytes] | None = None,
    person: str = "",
    gender: str = "",
    variant: int = 0,
    face_image: bytes | None = None,
) -> tuple[bytes, str]:
    """Full-length photo of the user wearing the outfit (all inputs JPEG bytes).

    `face_image` is an optional close-up (selfie) of the user's face; without it
    the face is cut from their full-length photo.

    Without a photo of the user (`user_image_bytes` is None), the outfit is shown
    on a faceless mannequin with their body shape.
    Returns the generated image bytes and their media type.
    """
    garment_images = garment_images or []
    pieces = _split_outfit(garment_prompt)
    mannequin = user_image_bytes is None
    first = 1 if mannequin else 2
    face = None if mannequin else (face_image or crop_face(user_image_bytes))
    if face is not None:
        first = 3
    parts = [{"text": build_tryon_instruction(
        garment_prompt, person, len(garment_images), gender, variant, mannequin, has_face=face is not None)}]
    if not mannequin:
        parts += [{"text": "Image 1: the person."}, image_part(user_image_bytes)]
    if face is not None:
        parts += [{"text": "Image 2: close-up of the same person's face. Their face in the result must match it."}, image_part(face)]
    for i, g in enumerate(garment_images):
        piece = pieces[i] if i < len(pieces) else "garment"
        where = " on both feet" if _is_shoes(piece) else ""
        parts += [{"text": f"Image {i + first}: the exact {_plain(piece)} to wear{where}."}, image_part(g)]
    logger.info(
        "Try-on: %d pieces, %d photos, face close-up %s, shoes %s",
        len(pieces), len(garment_images), face is not None,
        next(("photo" if i < len(garment_images) else "text only" for i, p in enumerate(pieces) if _is_shoes(p)), "none"),
    )
    # Lower temperature (older models only): copy the garments faithfully rather than invent.
    size = os.getenv("TRYON_IMAGE_SIZE", DEFAULT_TRYON_SIZE)
    content, media_type = _call_image_model(
        parts, "try-on engine", aspect_ratio="3:4", temperature=0.25, image_size=size)
    if face is not None and os.getenv("FACE_FIX", "1") != "0":
        content, media_type = fix_face(content, media_type, face)
    shoes_photo = next((garment_images[i] for i, p in enumerate(pieces) if _is_shoes(p) and i < len(garment_images)), None)
    if shoes_photo is not None and os.getenv("SHOE_FIX", "1") != "0":
        content, media_type = fix_shoes(content, media_type, shoes_photo)
    return _as_jpeg(content, media_type)


def _as_jpeg(content: bytes, media_type: str) -> tuple[bytes, str]:
    """A 2K PNG is several MB, too heavy for phones; the fix passes already return JPEG."""
    if media_type == "image/jpeg":
        return content, media_type
    try:
        with picture_work():
            buffer = io.BytesIO()
            Image.open(io.BytesIO(content)).convert("RGB").save(buffer, format="JPEG", quality=92)
        return buffer.getvalue(), "image/jpeg"
    except Exception:
        logger.exception("Couldn't convert the picture to JPEG; sending it as it is")
        return content, media_type


FACE_FIX_SIZE = 1024

FACE_FIX_INSTRUCTION = (
    "Image 1 is a close crop around the head of a person in a fashion photo. Image 2 is a reference photo "
    "of that person's real face.\n"
    "Redraw only the face in image 1 so it is unmistakably the person in image 2: the same face shape, eyes, "
    "eyebrows, nose, lips, jaw, beard or moustache, skin tone, marks, glasses and age. Use image 2 for every "
    "facial feature; do not average it with the face in image 1.\n"
    "Keep everything else in image 1 exactly as it is: the head's angle, size and position, the hair or head "
    "covering, the neck and clothes, the lighting direction and colour, the background and the framing. "
    "Do not beautify, smooth, slim or de-age the face. Photorealistic, sharp, natural skin texture, no text."
)


def fix_face(content: bytes, media_type: str, reference_face: bytes) -> tuple[bytes, str]:
    """Second pass: redraw the face at high resolution from the reference, then blend it back.

    In a full-length shot the face is small, so the image model redraws it from few
    pixels and the person stops looking like themselves. Here the face area is cut
    out, enlarged and fixed against the reference face, and only its middle is
    pasted back. Any problem returns the first picture unchanged.
    """
    try:
        with picture_work():
            picture = Image.open(io.BytesIO(content)).convert("RGB")
            box = find_face(picture)
            if box is None:
                logger.info("Face fix skipped: no face found in the result")
                return content, media_type
            crop = picture.crop(box).resize((FACE_FIX_SIZE, FACE_FIX_SIZE), Image.LANCZOS)
            buffer = io.BytesIO()
            crop.save(buffer, format="JPEG", quality=92)
        del picture, crop  # only the compressed bytes are kept while Gemini works
        parts = [
            {"text": FACE_FIX_INSTRUCTION},
            {"text": "Image 1: the crop to fix."}, image_part(buffer.getvalue()),
            {"text": "Image 2: the person's real face."}, image_part(reference_face),
        ]
        fixed_bytes, _ = _call_image_model(parts, "try-on engine", aspect_ratio="1:1", temperature=0.2)
        with picture_work():
            picture = Image.open(io.BytesIO(content)).convert("RGB")
            fixed = Image.open(io.BytesIO(fixed_bytes))
            out = paste_face(picture, fixed, box)
            result = io.BytesIO()
            out.save(result, format="JPEG", quality=92)
        logger.info("Face fix applied (face box %dpx)", box[2] - box[0])
        return result.getvalue(), "image/jpeg"
    except Exception:
        logger.exception("Face fix failed; keeping the first picture")
        return content, media_type


SHOE_FIX_INSTRUCTION = (
    "Image 1 is a close crop around the feet of a person in a fashion photo. Image 2 is a product photo of "
    "the exact shoes they must wear.\n"
    "Redraw only the shoes in image 1 so both feet wear exactly the pair in image 2: the same type, colour, "
    "material, toe shape, sole colour and thickness, laces or straps, heel height, stitching and logo placement. "
    "Copy image 2; do not invent or restyle anything.\n"
    "Keep everything else in image 1 exactly as it is: the feet's position, angle and size, the trouser hems "
    "(resting neatly on the shoes), the floor, shadows, lighting and framing. Photorealistic, sharp, no text."
)


def fix_shoes(content: bytes, media_type: str, shoes_photo: bytes) -> tuple[bytes, str]:
    """Second pass for the shoes: the feet are small in a full-length shot, so the model
    invents shoes. The feet area is cut out, enlarged, redrawn against the shoe photo
    and blended back. Any problem returns the picture unchanged."""
    try:
        with picture_work():
            picture = Image.open(io.BytesIO(content)).convert("RGB")
            box = find_feet(picture)
            if box is None:
                logger.info("Shoe fix skipped: no feet found in the result")
                return content, media_type
            crop = picture.crop(box).resize((FACE_FIX_SIZE, FACE_FIX_SIZE), Image.LANCZOS)
            buffer = io.BytesIO()
            crop.save(buffer, format="JPEG", quality=92)
        del picture, crop  # only the compressed bytes are kept while Gemini works
        parts = [
            {"text": SHOE_FIX_INSTRUCTION},
            {"text": "Image 1: the crop to fix."}, image_part(buffer.getvalue()),
            {"text": "Image 2: the exact shoes."}, image_part(shoes_photo),
        ]
        fixed_bytes, _ = _call_image_model(parts, "try-on engine", aspect_ratio="1:1", temperature=0.2)
        with picture_work():
            picture = Image.open(io.BytesIO(content)).convert("RGB")
            out = paste_face(picture, Image.open(io.BytesIO(fixed_bytes)), box, inset=(0.06, 0.08))
            result = io.BytesIO()
            out.save(result, format="JPEG", quality=92)
        logger.info("Shoe fix applied (feet box %dpx)", box[2] - box[0])
        return result.getvalue(), "image/jpeg"
    except Exception:
        logger.exception("Shoe fix failed; keeping the picture")
        return content, media_type


def clean_product_photo(photo_bytes: bytes, description: str = "") -> tuple[bytes, str]:
    """Turn a phone photo of a garment (JPEG bytes) into a clean white-background product photo."""
    parts = [{"text": build_clean_photo_instruction(description)}, image_part(photo_bytes)]
    model = os.getenv("GEMINI_CLEAN_MODEL", DEFAULT_CLEAN_MODEL)
    return _call_image_model(parts, "photo clean-up", aspect_ratio="1:1", model=model or None)


def generate_product_photo(description: str) -> tuple[bytes, str]:
    """Create a product photo from a text description (used for the demo wardrobe)."""
    return _call_image_model([{"text": build_product_photo_prompt(description)}], "photo generator")
