// Core types and reference data for the wardrobe stylist.

import type { Region } from "./regions";

export type Category = "top" | "bottom" | "dress" | "outer" | "shoes" | "socks" | "headwear" | "accessory";
export const CATEGORIES: Category[] = ["top", "bottom", "dress", "outer", "shoes", "socks", "headwear", "accessory"];

/** 1 = light / casual, 2 = medium / smart, 3 = warm / dressy */
export type Level = 1 | 2 | 3;

export type Occasion = "everyday" | "work" | "evening" | "celebration";
export const OCCASIONS: Occasion[] = ["everyday", "work", "evening", "celebration"];
export const OCCASION_FORMALITY: Record<Occasion, Level> = { everyday: 1, work: 2, evening: 2, celebration: 3 };

export type ColorId =
    | "black" | "white" | "grey" | "navy" | "beige" | "camel" | "brown" | "denim"
    | "olive" | "green" | "blue" | "burgundy" | "red" | "pink" | "yellow" | "purple"
    | "cream" | "khaki" | "lightblue" | "teal" | "mint" | "orange" | "mustard" | "coral" | "lilac" | "silver" | "gold" | "multi";

export interface ColorInfo {
    id: ColorId;
    hex: string;
    neutral: boolean;
    /** Left out of colour detection from photos (e.g. "multicolour"). */
    noDetect?: boolean;
}

export const COLORS: ColorInfo[] = [
    { id: "black", hex: "#1f1f1f", neutral: true },
    { id: "white", hex: "#f7f5ef", neutral: true },
    { id: "grey", hex: "#9a9ea3", neutral: true },
    { id: "navy", hex: "#1f2d4d", neutral: true },
    { id: "beige", hex: "#e2d3b8", neutral: true },
    { id: "camel", hex: "#c19a6b", neutral: true },
    { id: "brown", hex: "#6b4a34", neutral: true },
    { id: "denim", hex: "#4f6d8f", neutral: true },
    { id: "olive", hex: "#6b6e3a", neutral: false },
    { id: "green", hex: "#2f7d55", neutral: false },
    { id: "blue", hex: "#3a7bd5", neutral: false },
    { id: "burgundy", hex: "#7a2335", neutral: false },
    { id: "red", hex: "#d0353f", neutral: false },
    { id: "pink", hex: "#e9a3b8", neutral: false },
    { id: "yellow", hex: "#e8c23a", neutral: false },
    { id: "purple", hex: "#7d5ba6", neutral: false },
    { id: "cream", hex: "#efe6d2", neutral: true },
    { id: "khaki", hex: "#a8996a", neutral: true },
    { id: "lightblue", hex: "#a9c8e8", neutral: false },
    { id: "teal", hex: "#2a7f84", neutral: false },
    { id: "mint", hex: "#a8dcc4", neutral: false },
    { id: "orange", hex: "#e57c2f", neutral: false },
    { id: "mustard", hex: "#c99a2e", neutral: false },
    { id: "coral", hex: "#f08070", neutral: false },
    { id: "lilac", hex: "#c3a6d8", neutral: false },
    { id: "silver", hex: "#c7c9cc", neutral: true, noDetect: true },
    { id: "gold", hex: "#c8a24a", neutral: false, noDetect: true },
    { id: "multi", hex: "#b0a0c0", neutral: false, noDetect: true },
];

export const colorInfo = (id: ColorId): ColorInfo => COLORS.find((c) => c.id === id) ?? COLORS[0];

export interface Item {
    id: string;
    category: Category;
    color: ColorId;
    warmth: Level;
    formality: Level;
    /** Long sleeves (tops, dresses, outerwear) */
    longSleeves: boolean;
    /** Ankle / floor length (bottoms, dresses) */
    longLength: boolean;
    /** Garment type id from the clothing database, e.g. "jeans" or "wool-coat". */
    type?: string;
    /** Material id from the clothing database. */
    material?: string;
    /** Pattern id from the clothing database; plain when left out. */
    pattern?: string;
    name?: string;
    brand?: string;
    size?: string;
    /** What it cost, in euros (entered in the user's local money). */
    price?: number;
    /** How it's cut: skinny, slim, straight, wide, oversized… (see lib/details.ts). Old items may say "loose". */
    fit?: string;
    /** Rise, length, neckline, sleeve, heel and denim wash, by detail key (lib/details.ts). */
    details?: Partial<Record<"rise" | "length" | "neckline" | "sleeve" | "heel" | "wash", string>>;
    photo?: string;
    /** The photo is a clean product shot on white (AI clean-up), so show it whole. */
    photoClean?: boolean; // small JPEG data URL
    wornDates: string[]; // ISO dates, newest first
    addedAt: string;
}

export type Wear = "women" | "men" | "all";
export type Fit = "slim" | "regular" | "loose";
/**
 * Body shape, from apparel research: FFIT for women (Simmons, Istook & Devarajan 2004)
 * and the shapes used in men's sizing studies. "pear" is the triangle and "apple" the oval.
 */
export type Shape = "hourglass" | "pear" | "inverted" | "rectangle" | "apple" | "trapezoid";
export const SHAPES_FOR: Record<"women" | "men", Shape[]> = {
    women: ["hourglass", "pear", "inverted", "rectangle", "apple"],
    men: ["inverted", "trapezoid", "rectangle", "pear", "apple"],
};
export const FITS: Fit[] = ["slim", "regular", "loose"];
export type HeadwearPref = "cold" | "always" | "never";

export type StyleVibe = "minimal" | "classic" | "street" | "elegant" | "sporty";

export interface Profile {
    name: string;
    /** Whose clothes to suggest (garment types and shop ideas). */
    wear: Wear;
    /** Only long sleeves and full-length pieces. */
    modest: boolean;
    /** When to add a scarf, hat, cap or head covering. */
    headwear: HeadwearPref;
    vibes: StyleVibe[];
    city: { name: string; lat: number; lon: number } | null;
    budget: number; // max euros per item
    /** Where they shop: currency and stores. Guessed from the city when not set. */
    region?: Region;
    /** Wears regional traditional dress (thobe, abaya, shemagh…), so it's suggested too. */
    traditional?: boolean;
    photo?: string; // optional full-body photo for AI previews
    /** Optional close-up of their face (selfie): keeps the face true in AI previews. Stays on the phone. */
    facePhoto?: string;
    /** Optional, for the AI preview: age is worked out from it. */
    birthYear?: number;
    /** Optional, in cm, for the AI preview. */
    heightCm?: number;
    /** Optional body measurements in cm, for the AI preview. */
    shoulderCm?: number;
    /** Optional weight in kg and body build, so the AI picture keeps their real shape. */
    weightKg?: number;
    hipCm?: number;
    shape?: Shape;
    chestCm?: number;
    waistCm?: number;
    onboarded: boolean;
    /** Google Calendar permission was given once, so the button reads "Update". */
    calendarLinked?: boolean;
}

export const DEFAULT_PROFILE: Profile = {
    name: "",
    wear: "all",
    modest: false,
    headwear: "cold",
    vibes: [],
    city: null,
    budget: 60,
    onboarded: false,
};

export const newId = () => Math.random().toString(36).slice(2, 10);

export const today = () => new Date().toISOString().slice(0, 10);

export function daysSince(iso: string | undefined): number | null {
    if (!iso) return null;
    return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

/** Map an RGB value to the closest palette colour. */
export function nearestColor(r: number, g: number, b: number): ColorId {
    let best: ColorId = "black";
    let bestDist = Infinity;
    for (const c of COLORS) {
        if (c.noDetect) continue;
        const n = parseInt(c.hex.slice(1), 16);
        const dr = r - (n >> 16), dg = g - ((n >> 8) & 255), db = b - (n & 255);
        // Weighted distance roughly matching human perception.
        const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
        if (d < bestDist) { bestDist = d; best = c.id; }
    }
    return best;
}

/** Downscale a photo and detect the garment's main colour from the centre of the frame. */
export async function processPhoto(file: Blob, maxSide = 480): Promise<{ dataUrl: string; color: ColorId }> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // Sample the middle third, where the garment usually is.
    const w = canvas.width, h = canvas.height;
    const data = ctx.getImageData(Math.floor(w / 3), Math.floor(h / 3), Math.max(1, Math.floor(w / 3)), Math.max(1, Math.floor(h / 3))).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 16) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    const color = n ? nearestColor(r / n, g / n, b / n) : "black";
    autoLevels(ctx, w, h);
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.85), color };
}

/**
 * Gentle on-device touch-up for dim phone photos: stretch brightness so the
 * darkest 1% becomes black and the brightest 1% white. The same curve is
 * applied to all channels, so the garment's colour doesn't shift.
 */
function autoLevels(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) hist[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
    const total = w * h, cut = total * 0.01;
    let lo = 0, hi = 255, acc = 0;
    while (lo < 255 && (acc += hist[lo]) < cut) lo++;
    acc = 0;
    while (hi > 0 && (acc += hist[hi]) < cut) hi--;
    // Already well exposed, or a nearly flat image: leave it alone.
    if (hi - lo < 40 || (lo < 8 && hi > 247)) return;
    // Don't push too hard; a light lift is enough.
    lo = Math.min(lo, 40); hi = Math.max(hi, 200);
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) lut[v] = ((v - lo) * 255) / (hi - lo);
    for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; }
    ctx.putImageData(img, 0, 0);
}

/** Sensible defaults when the user picks a category, so most items need one tap. */
export function defaultsFor(category: Category): Pick<Item, "warmth" | "formality" | "longSleeves" | "longLength"> {
    switch (category) {
        case "outer": return { warmth: 3, formality: 2, longSleeves: true, longLength: false };
        case "dress": return { warmth: 2, formality: 2, longSleeves: true, longLength: true };
        case "bottom": return { warmth: 2, formality: 1, longSleeves: false, longLength: true };
        case "shoes": return { warmth: 2, formality: 1, longSleeves: false, longLength: false };
        case "headwear": return { warmth: 2, formality: 2, longSleeves: false, longLength: false };
        case "socks": return { warmth: 1, formality: 1, longSleeves: false, longLength: false };
        case "accessory": return { warmth: 1, formality: 2, longSleeves: false, longLength: false };
        default: return { warmth: 2, formality: 1, longSleeves: true, longLength: false };
    }
}
