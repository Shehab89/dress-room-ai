// Finer details of a piece, the way stores and stylists describe it: the fit of
// trousers (skinny, slim, straight, wide…), the rise, the neckline, the sleeve,
// the heel, the denim wash. Which details apply depends on the kind of piece.

import type { Category, Item, Profile, Shape } from "./wardrobe";

export type DetailKey = "fit" | "rise" | "length" | "neckline" | "sleeve" | "heel" | "wash";
export const DETAIL_KEYS: DetailKey[] = ["fit", "rise", "length", "neckline", "sleeve", "heel", "wash"];

interface Words { en: string; ar: string; /** Words stores use, when different from the English label. */ q?: string; nl?: string; de?: string }

export const DETAIL_VALUES: Record<DetailKey, Record<string, Words>> = {
    fit: {
        skinny: { en: "Skinny", ar: "سكيني (ضيق جدًا)", q: "skinny" },
        slim: { en: "Slim fit", ar: "سليم فيت (ضيق)", q: "slim fit" },
        straight: { en: "Straight", ar: "ستريت (مستقيم)", q: "straight leg", nl: "straight fit", de: "Straight Fit" },
        regular: { en: "Regular fit", ar: "ريغولر (عادي)", q: "regular fit" },
        tapered: { en: "Tapered", ar: "تابرد (يضيق تحت)", q: "tapered" },
        relaxed: { en: "Relaxed", ar: "ريلاكسد (مريح)", q: "relaxed fit" },
        wide: { en: "Wide leg", ar: "واسع الرجل", q: "wide leg", nl: "wijde pijp", de: "weites Bein" },
        bootcut: { en: "Bootcut", ar: "بوت كت (واسع قليلًا تحت)", q: "bootcut" },
        flared: { en: "Flared", ar: "شارلستون (فلير)", q: "flared", nl: "flared", de: "Schlaghose" },
        baggy: { en: "Baggy", ar: "باغي (واسع جدًا)", q: "baggy" },
        oversized: { en: "Oversized", ar: "أوفر سايز", q: "oversized" },
        cropped: { en: "Cropped", ar: "كروب (قصير)", q: "cropped" },
        bodycon: { en: "Bodycon", ar: "ضيق على الجسم", q: "bodycon" },
        fitted: { en: "Fitted", ar: "محدد على الجسم", q: "fitted" },
        aline: { en: "A-line", ar: "قصّة A (واسع من تحت)", q: "a-line", nl: "a-lijn", de: "A-Linie" },
        flowy: { en: "Flowy", ar: "منسدل وواسع", q: "flowy" },
        loose: { en: "Loose / oversized", ar: "واسعة (أوفر سايز)", q: "loose fit" },
    },
    rise: {
        low: { en: "Low rise", ar: "خصر منخفض", q: "low rise", nl: "lage taille", de: "Low Waist" },
        mid: { en: "Mid rise", ar: "خصر متوسط", q: "mid rise", nl: "middelhoge taille", de: "Mid Waist" },
        high: { en: "High rise", ar: "خصر عالي", q: "high waisted", nl: "hoge taille", de: "High Waist" },
    },
    length: {
        cropped: { en: "Cropped", ar: "قصير (فوق الكاحل)", q: "cropped", nl: "cropped", de: "cropped" },
        ankle: { en: "Ankle length", ar: "للكاحل", q: "ankle length", nl: "enkellengte", de: "knöchellang" },
        full: { en: "Full length", ar: "طويل كامل", q: "", nl: "", de: "" },
        mini: { en: "Mini", ar: "قصير (ميني)", q: "mini", nl: "mini", de: "Mini" },
        knee: { en: "Knee length", ar: "للركبة", q: "knee length", nl: "knielengte", de: "knielang" },
        midi: { en: "Midi", ar: "ميدي (تحت الركبة)", q: "midi", nl: "midi", de: "Midi" },
        maxi: { en: "Maxi", ar: "ماكسي (للأرض)", q: "maxi", nl: "maxi", de: "Maxi" },
        short: { en: "Short (waist)", ar: "قصير (للخصر)", q: "cropped", nl: "kort", de: "kurz" },
        hip: { en: "Hip length", ar: "للورك", q: "", nl: "", de: "" },
        long: { en: "Long (below knee)", ar: "طويل (تحت الركبة)", q: "long", nl: "lange", de: "lang" },
    },
    neckline: {
        crew: { en: "Crew neck", ar: "ياقة دائرية", q: "crew neck", nl: "ronde hals", de: "Rundhals" },
        vneck: { en: "V-neck", ar: "ياقة V", q: "v-neck", nl: "v-hals", de: "V-Ausschnitt" },
        scoop: { en: "Scoop neck", ar: "ياقة دائرية واسعة", q: "scoop neck", nl: "ronde hals", de: "U-Ausschnitt" },
        square: { en: "Square neck", ar: "ياقة مربعة", q: "square neck", nl: "vierkante hals", de: "Karree-Ausschnitt" },
        boat: { en: "Boat neck", ar: "ياقة قارب", q: "boat neck", nl: "boothals", de: "U-Boot-Ausschnitt" },
        collar: { en: "Collar", ar: "بياقة قميص", q: "collared", nl: "kraag", de: "Kragen" },
        mandarin: { en: "Mandarin collar", ar: "ياقة صينية (ماندرين)", q: "mandarin collar", nl: "maokraag", de: "Stehkragen" },
        turtle: { en: "High / turtle neck", ar: "ياقة عالية (رقبة)", q: "high neck", nl: "col", de: "Rollkragen" },
        hood: { en: "Hooded", ar: "بغطاء رأس", q: "hooded", nl: "capuchon", de: "Kapuze" },
        offshoulder: { en: "Off-shoulder", ar: "مكشوف الكتف", q: "off shoulder", nl: "off shoulder", de: "Off-Shoulder" },
        halter: { en: "Halter", ar: "رسن (حول الرقبة)", q: "halter neck", nl: "halter", de: "Neckholder" },
    },
    sleeve: {
        sleeveless: { en: "Sleeveless", ar: "بدون أكمام", q: "sleeveless", nl: "mouwloos", de: "ärmellos" },
        short: { en: "Short sleeves", ar: "كم قصير", q: "short sleeve", nl: "korte mouw", de: "kurzarm" },
        threequarter: { en: "3/4 sleeves", ar: "كم ثلاثة أرباع", q: "3/4 sleeve", nl: "driekwart mouw", de: "3/4-Arm" },
        long: { en: "Long sleeves", ar: "كم طويل", q: "long sleeve", nl: "lange mouw", de: "langarm" },
        puff: { en: "Puff sleeves", ar: "كم منفوخ", q: "puff sleeve", nl: "pofmouw", de: "Puffärmel" },
    },
    heel: {
        flat: { en: "Flat", ar: "بدون كعب", q: "flat", nl: "plat", de: "flach" },
        low: { en: "Low heel (2–4 cm)", ar: "كعب منخفض", q: "low heel", nl: "lage hak", de: "niedriger Absatz" },
        mid: { en: "Mid heel (5–7 cm)", ar: "كعب متوسط", q: "mid heel", nl: "middelhoge hak", de: "mittlerer Absatz" },
        high: { en: "High heel (8 cm+)", ar: "كعب عالي", q: "high heel", nl: "hoge hak", de: "hoher Absatz" },
    },
    wash: {
        light: { en: "Light wash", ar: "غسلة فاتحة", q: "light wash", nl: "light wash", de: "helle Waschung" },
        medium: { en: "Mid wash", ar: "غسلة متوسطة", q: "mid wash", nl: "medium wash", de: "mittlere Waschung" },
        dark: { en: "Dark wash", ar: "غسلة غامقة", q: "dark wash", nl: "dark wash", de: "dunkle Waschung" },
        raw: { en: "Raw / rinse", ar: "خام (بدون غسيل)", q: "raw denim", nl: "raw denim", de: "Raw Denim" },
    },
};

const TROUSERS = new Set(["jeans", "trousers", "wide-leg-trousers", "suit-trousers", "chinos", "cargo-trousers", "joggers", "tracksuit-bottoms", "sirwal", "culottes"]);
const SHORTS = new Set(["shorts", "swim-shorts"]);
const SKIRT_FIXED_LENGTH = new Set(["mini-skirt", "midi-skirt", "maxi-skirt", "midi-dress", "maxi-dress"]);
const DENIM = new Set(["jeans", "denim-skirt", "denim-jacket"]);
const HEELED = new Set(["heels", "block-heels", "kitten-heels", "wedges", "platform-shoes", "mules", "ankle-boots", "knee-boots", "over-knee-boots", "sandals", "chelsea-boots"]);
// Pieces whose neckline is part of what they are.
const NECK_FIXED = new Set(["turtleneck", "hoodie", "polo", "shirt", "short-sleeve-shirt", "dress-shirt", "linen-shirt", "flannel-shirt", "henley", "shirt-dress", "overshirt"]);
const SLEEVE_FIXED = new Set(["tank-top", "vest-top", "camisole", "long-sleeve-tee", "short-sleeve-shirt", "t-shirt"]);

/** Which details apply to a piece, and the choices for each, most common first. */
export function detailOptions(category: Category | null, type?: string): Partial<Record<DetailKey, string[]>> {
    const t = type ?? "";
    const out: Partial<Record<DetailKey, string[]>> = {};
    switch (category) {
        case "bottom":
            if (t === "leggings") break;
            if (TROUSERS.has(t) || !t) {
                out.fit = t === "jeans"
                    ? ["skinny", "slim", "straight", "regular", "tapered", "relaxed", "wide", "bootcut", "flared", "baggy"]
                    : ["slim", "straight", "regular", "tapered", "relaxed", "wide", "flared", "baggy"];
                out.rise = ["low", "mid", "high"];
                out.length = ["cropped", "ankle", "full"];
            } else if (SHORTS.has(t)) {
                out.fit = ["slim", "regular", "relaxed", "baggy"];
                out.rise = ["low", "mid", "high"];
            } else {
                out.fit = ["fitted", "aline", "flowy"];
                out.rise = ["mid", "high"];
                if (!SKIRT_FIXED_LENGTH.has(t)) out.length = ["mini", "knee", "midi", "maxi"];
            }
            break;
        case "top":
            out.fit = ["slim", "regular", "relaxed", "oversized", "cropped"];
            if (!NECK_FIXED.has(t)) out.neckline = ["crew", "vneck", "scoop", "square", "boat", "collar", "mandarin", "turtle", "hood", "offshoulder", "halter"];
            if (!SLEEVE_FIXED.has(t)) out.sleeve = ["sleeveless", "short", "threequarter", "long", "puff"];
            break;
        case "dress":
            out.fit = ["bodycon", "fitted", "aline", "straight", "flowy"];
            if (!NECK_FIXED.has(t)) out.neckline = ["crew", "vneck", "scoop", "square", "boat", "collar", "mandarin", "turtle", "offshoulder", "halter"];
            out.sleeve = ["sleeveless", "short", "threequarter", "long", "puff"];
            if (!SKIRT_FIXED_LENGTH.has(t)) out.length = ["mini", "knee", "midi", "maxi"];
            break;
        case "outer":
            out.fit = ["slim", "regular", "relaxed", "oversized"];
            out.length = ["short", "hip", "knee", "long"];
            break;
        case "shoes":
            if (HEELED.has(t)) out.heel = ["flat", "low", "mid", "high"];
            break;
    }
    if (DENIM.has(t)) out.wash = ["light", "medium", "dark", "raw"];
    return out;
}

/** A detail of an item; older items keep their fit in `fit` ("loose" read as relaxed/oversized). */
export function detailOf(item: Pick<Item, "fit" | "details" | "category">, key: DetailKey): string | undefined {
    if (key === "fit") {
        if (item.fit === "loose") return item.category === "bottom" ? "relaxed" : item.category === "dress" ? "flowy" : "oversized";
        return item.fit;
    }
    return item.details?.[key];
}

/** The fields to save when one detail changes; sleeves and length keep the simple flags in step. */
export function setDetail(item: Pick<Item, "details" | "category">, key: DetailKey, value: string | undefined): Partial<Item> {
    if (key === "fit") return { fit: value };
    const details = { ...item.details, [key]: value };
    if (!value) delete details[key];
    const patch: Partial<Item> = { details: Object.keys(details).length ? details : undefined };
    if (key === "sleeve" && value) patch.longSleeves = value === "long" || value === "threequarter";
    if (key === "length" && value) patch.longLength = ["full", "ankle", "maxi", "long"].includes(value);
    return patch;
}

export const detailName = (key: DetailKey, value: string, lang: "en" | "ar") => DETAIL_VALUES[key][value]?.[lang] ?? value;

/** Store search words for an item's details, e.g. "wide leg" or "slim fit dark wash", in the store's
 * language. At most two, the ones stores filter on most, so searches still find products. */
export function detailQuery(item: Pick<Item, "fit" | "details" | "category" | "type">, lang: "en" | "nl" | "de"): string {
    const opts = detailOptions(item.category, item.type);
    const order: DetailKey[] = ["fit", "wash", "heel", "rise", "sleeve", "neckline", "length"];
    return order
        .filter((k) => opts[k])
        .map((k) => {
            const v = detailOf(item, k);
            const w = v ? DETAIL_VALUES[k][v] : undefined;
            if (!w) return "";
            return (lang === "en" ? w.q : w[lang]) ?? w.q ?? w.en.toLowerCase();
        })
        .filter(Boolean).slice(0, 2).join(" ");
}

/** Plain English for the AI picture, e.g. "high-rise wide-leg, dark wash". */
export function detailDescription(item: Pick<Item, "fit" | "details" | "category" | "type">): string {
    return DETAIL_KEYS
        .map((k) => { const v = detailOf(item, k); return v ? DETAIL_VALUES[k][v]?.en.toLowerCase() : undefined; })
        .filter(Boolean).join(", ");
}

/** All allowed values, for the photo reader. */
export const allDetailValues = () => Object.fromEntries(DETAIL_KEYS.map((k) => [k, Object.keys(DETAIL_VALUES[k]).filter((v) => v !== "loose")]));

// What a stylist picks for each body shape: balance the narrow part with volume
// and keep the wide part clean. Sources: the usual FFIT-based guidance.
const SHAPE_FIT: Record<Shape, Partial<Record<Category, string[]>>> = {
    pear: { bottom: ["straight", "bootcut", "wide", "aline"], top: ["regular", "relaxed"], dress: ["aline", "fitted"], outer: ["regular"] },
    inverted: { bottom: ["wide", "flared", "bootcut", "straight", "aline"], top: ["regular", "slim"], dress: ["aline", "flowy"], outer: ["regular"] },
    apple: { bottom: ["straight", "bootcut", "regular"], top: ["relaxed", "regular"], dress: ["aline", "flowy", "straight"], outer: ["regular", "relaxed"] },
    rectangle: { bottom: ["straight", "slim", "wide", "flared"], top: ["regular", "fitted", "slim"], dress: ["fitted", "aline"], outer: ["slim", "regular"] },
    hourglass: { bottom: ["slim", "bootcut", "flared", "straight", "fitted"], top: ["slim", "fitted", "regular"], dress: ["fitted", "bodycon", "aline"], outer: ["slim", "regular"] },
    trapezoid: { bottom: ["slim", "straight", "tapered"], top: ["slim", "regular"], outer: ["slim", "regular"] },
};

/** The fit a stylist would suggest for this piece on this person, if they know their shape. */
export function idealFit(item: Pick<Item, "category" | "type">, profile: Pick<Profile, "shape">): string | undefined {
    if (!profile.shape) return undefined;
    const allowed = detailOptions(item.category, item.type).fit;
    return SHAPE_FIT[profile.shape][item.category]?.find((f) => allowed?.includes(f));
}

/** Balanced proportions: two big volumes (oversized top + wide trousers) look sloppy unless it's street style. */
export function proportionScore(base: Pick<Item, "fit" | "details" | "category">[]): number {
    const top = base.find((b) => b.category === "top"), bottom = base.find((b) => b.category === "bottom");
    if (!top || !bottom) return 0;
    const bigTop = ["oversized", "relaxed"].includes(detailOf(top, "fit") ?? "");
    const bigBottom = ["wide", "baggy", "flared", "relaxed"].includes(detailOf(bottom, "fit") ?? "");
    const slimTop = ["slim", "fitted", "cropped"].includes(detailOf(top, "fit") ?? "");
    const slimBottom = ["skinny", "slim"].includes(detailOf(bottom, "fit") ?? "");
    if (bigTop && bigBottom) return -1;
    if ((bigTop && slimBottom) || (slimTop && bigBottom)) return 0.6;
    return 0;
}
