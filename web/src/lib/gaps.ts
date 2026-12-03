// "Fill the gaps": which piece would add the most new outfits to what the user
// already owns. Ideas come from the clothing database (type + colour), not from
// a product list, and "Find in stores" searches real shops.

import { GARMENT_TYPES, type GarmentType } from "./clothing-db";
import { compatible, modestOk, outfitsUnlocked, similarOwned, sizeHint } from "./stylist";
import type { ColorId, Item, Profile } from "./wardrobe";

// Colours that combine with almost anything, plus a few easy accents.
const IDEA_COLORS: ColorId[] = ["black", "white", "navy", "grey", "beige", "camel", "brown", "denim", "olive", "burgundy"];

export interface GapIdea {
    item: Item;
    /** New outfits it would make with the user's clothes. */
    n: number;
    size: { size: string; fromBrand: boolean } | null;
    pairs: Item[];
}

const fitsWearer = (g: GarmentType, wear: Profile["wear"]) => g.for === "all" || wear === "all" || g.for === wear;

function candidate(g: GarmentType, color: ColorId): Item {
    return {
        id: `idea-${g.id}-${color}`, category: g.cat, type: g.id, color, material: g.material,
        warmth: g.warmth, formality: g.formality, longSleeves: g.longSleeves, longLength: g.longLength,
        wornDates: [], addedAt: "",
    };
}

/** Best ideas first: one per garment type, at most two per category, with varied colours. */
export function gapIdeas(items: Item[], profile: Pick<Profile, "wear" | "modest" | "headwear">, limit = 12): GapIdea[] {
    if (!items.length) return [];
    const all: GapIdea[] = [];
    for (const g of GARMENT_TYPES) {
        if (!fitsWearer(g, profile.wear)) continue;
        if (g.cat === "headwear" && profile.headwear === "never") continue;
        for (const color of IDEA_COLORS) {
            if (color === "denim" && g.material !== "denim") continue;
            const item = candidate(g, color);
            if (!modestOk(item, profile.modest) || similarOwned(item, items).length) continue;
            const n = outfitsUnlocked(item, items, profile.modest);
            if (n > 0) all.push({ item, n, size: null, pairs: [] });
        }
    }

    // Greedy pick: most new outfits first, nudged towards colours the user (and this list) has little of.
    const owned = (c: ColorId) => items.filter((i) => i.color === c).length;
    const picked: GapIdea[] = [];
    const usedTypes = new Set<string>();
    const perCat = new Map<string, number>();
    const usedColors = new Map<ColorId, number>();
    while (picked.length < limit) {
        let best: GapIdea | undefined;
        let bestScore = -Infinity;
        for (const idea of all) {
            const { type, category, color } = idea.item;
            if (usedTypes.has(type!) || (perCat.get(category) ?? 0) >= 2) continue;
            const score = idea.n - owned(color) * 0.3 - (usedColors.get(color) ?? 0) * 1.5;
            if (score > bestScore) { bestScore = score; best = idea; }
        }
        if (!best) break;
        const { type, category, color } = best.item;
        usedTypes.add(type!);
        perCat.set(category, (perCat.get(category) ?? 0) + 1);
        usedColors.set(color, (usedColors.get(color) ?? 0) + 1);
        picked.push({
            ...best,
            size: sizeHint(best.item, items),
            pairs: items.filter((i) => i.category !== category && compatible(best!.item, i) && modestOk(i, profile.modest)).slice(0, 3),
        });
    }
    return picked;
}
