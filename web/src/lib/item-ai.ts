// AI help when adding clothes: read the photo and fill in the details, using
// the clothing database ids so the answer always fits the app.

import { BRANDS, GARMENT_TYPES, MATERIALS, PATTERNS, garmentType, typeDefaults } from "./clothing-db";
import { allDetailValues, DETAIL_KEYS, detailOf, detailOptions, setDetail, type DetailKey } from "./details";
import { COLORS, type Category, type ColorId, type Item, type Level } from "./wardrobe";

export interface ItemAnalysis {
    is_clothing: boolean;
    type: string | null;
    color: ColorId | null;
    pattern: string | null;
    material: string | null;
    brand: string | null;
    size: string | null;
    warmth: Level;
    formality: Level;
    long_sleeves: boolean;
    long_length: boolean;
    name: string | null;
    /** Fit, rise, neckline… read from the photo; only the ones it can see. */
    details?: Partial<Record<DetailKey, string | null>>;
}

/** Allowed values sent with each request, straight from the database. */
export const analysisOptions = () => ({
    types: GARMENT_TYPES.map((g) => g.id),
    colors: COLORS.map((c) => c.id),
    patterns: PATTERNS.map((p) => p.id),
    materials: MATERIALS.map((m) => m.id),
    brands: BRANDS.map((b) => b.name),
    details: allDetailValues(),
});

export type AiState = "reading" | "filled" | "off" | "failed" | "notClothing";

export type Draft = Omit<Item, "category"> & {
    category: Category | null;
    /** The other version of the photo (original or cleaned), to switch back and forth. */
    altPhoto?: string;
    ai?: AiState;
    cleaning?: boolean;
};

/** Strip the editing-only fields before saving. */
export function toItem(d: Draft): Item {
    const item = { ...d } as Partial<Draft>;
    delete item.altPhoto; delete item.ai; delete item.cleaning;
    return item as Item;
}

/**
 * Merge the AI's reading into a draft. If the user hasn't picked a type yet, the
 * AI fills everything; otherwise it only fills what's still empty.
 */
export function applyAnalysis(d: Draft, r: ItemAnalysis): Draft {
    if (!r.is_clothing) return { ...d, ai: "notClothing" };
    return withDetails(applyBasics(d, r), r);
}

/** Fill the details the photo shows and that fit this kind of piece, keeping any the user picked. */
function withDetails(d: Draft, r: ItemAnalysis): Draft {
    if (!d.category || !r.details) return d;
    const item = { ...d, category: d.category };
    const options = detailOptions(d.category, d.type);
    let out: Draft = d;
    for (const k of DETAIL_KEYS) {
        const v = r.details[k];
        if (v && options[k]?.includes(v) && !detailOf(item, k)) out = { ...out, ...setDetail({ ...out, category: d.category }, k, v) };
    }
    return out;
}

function applyBasics(d: Draft, r: ItemAnalysis): Draft {
    const g = garmentType(r.type ?? undefined);
    const empty = {
        brand: d.brand || r.brand || undefined,
        size: d.size || r.size || undefined,
        pattern: d.pattern ?? (r.pattern && r.pattern !== "solid" ? r.pattern : undefined),
        material: d.material ?? r.material ?? undefined,
    };
    if (d.category) return { ...d, ...empty, ai: "filled" };
    if (!g) return { ...d, ...empty, ai: "failed" };
    return {
        ...d,
        ...typeDefaults(g),
        ...empty,
        material: r.material ?? g.material,
        color: r.color ?? d.color,
        warmth: r.warmth,
        formality: r.formality,
        longSleeves: r.long_sleeves,
        longLength: r.long_length,
        ai: "filled",
    };
}
