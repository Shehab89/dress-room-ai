"""Create clean product photos for the demo wardrobe and the shop examples.

Run once from ai-engine/ with GEMINI_API_KEY set:

    python -m scripts.make_sample_photos            # only missing photos
    python -m scripts.make_sample_photos --force    # redo all

Photos are saved to web/public/clothes/<id>.jpg and listed in
web/src/lib/sample-photos.json, which the web app reads to know which exist.
"""
import argparse
import io
import json
import sys
from pathlib import Path

from dotenv import load_dotenv
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from core.image_synthesis import generate_product_photo  # noqa: E402

load_dotenv()

WEB = Path(__file__).resolve().parents[2] / "web"
OUT_DIR = WEB / "public" / "clothes"
MANIFEST = WEB / "src" / "lib" / "sample-photos.json"
SIZE = 640

# Keep in sync with the ids in web/src/lib/catalog.ts. Men's items that are the
# same as a women's item reuse its photo there, so they are not listed here.
ITEMS = {
    # Demo wardrobe (women)
    "w1": "a plain white cotton button-up shirt with long sleeves",
    "w2": "a grey knitted crew-neck wool jumper",
    "w3": "a navy blue long-sleeved silky blouse",
    "w4": "a plain green short-sleeved cotton T-shirt",
    "w5": "black tailored straight-leg trousers",
    "w6": "classic mid-blue denim jeans",
    "w7": "beige wide-leg tailored trousers",
    "w8": "a navy blue long-sleeved maxi dress",
    "w9": "a black wool knee-length coat",
    "w10": "a classic mid-blue denim jacket",
    "w11": "a pair of plain white leather sneakers",
    "w12": "a pair of black leather ankle boots",
    "w13": "a grey wool scarf, neatly folded",
    "w14": "a beige silk scarf, neatly folded",
    # Demo wardrobe (men / everyone)
    "m1": "a white men's oxford button-down shirt",
    "m3": "a navy blue men's piqué polo shirt",
    "m7": "beige men's slim chino trousers",
    "m8": "a navy blue men's tailored blazer",
    "m12": "a pair of brown leather lace-up boots",
    "m14": "a black rib-knit beanie hat",
    # Shop examples
    "s1": "a bright yellow padded puffer winter jacket",
    "s2": "a camel wool-blend long coat",
    "s3": "a white relaxed poplin shirt",
    "s4": "a beige merino wool crew-neck jumper",
    "s5": "black high-waisted wide-leg trousers",
    "s6": "mid-blue straight-leg jeans",
    "s7": "a burgundy satin long-sleeved maxi dress",
    "s8": "an olive green long shirt dress with long sleeves",
    "s9": "a pair of white leather sneakers with three stripes",
    "s10": "a pair of black leather loafers",
    "s11": "a camel wool scarf, neatly folded",
    "s12": "a navy rib-knit beanie hat",
    "s13": "a plain pink short-sleeved cotton T-shirt",
    "s14": "a navy light trench coat",
    "s15": "a navy wool-blend men's blazer",
    "s16": "beige men's slim-fit chinos",
    "s17": "a light blue oxford shirt",
    "s18": "a beige jersey head scarf, neatly folded",
}


def save_square_jpeg(data: bytes, path: Path) -> None:
    image = Image.open(io.BytesIO(data)).convert("RGB")
    side = min(image.size)
    left, top = (image.width - side) // 2, (image.height - side) // 2
    image = image.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS)
    image.save(path, format="JPEG", quality=85, optimize=True, progressive=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="recreate photos that already exist")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for item_id, description in ITEMS.items():
        path = OUT_DIR / f"{item_id}.jpg"
        if path.exists() and not args.force:
            continue
        print(f"{item_id}: {description}")
        try:
            data, _ = generate_product_photo(description)
        except Exception as exc:  # keep going; rerun later fills the gaps
            print(f"  failed: {getattr(exc, 'detail', exc)}")
            continue
        save_square_jpeg(data, path)

    done = sorted(p.stem for p in OUT_DIR.glob("*.jpg"))
    MANIFEST.write_text(json.dumps(done, indent=2) + "\n")
    print(f"{len(done)} photos in {OUT_DIR}")


if __name__ == "__main__":
    main()
