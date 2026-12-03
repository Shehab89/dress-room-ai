// "Fill the gaps": which piece to buy next. Every idea suits today's weather and
// completes a full outfit with what the user already owns. Ideas come from the
// clothing database (type + colour), not from a product list, and "Find in
// stores" searches real shops.

import { pickBrands, type BrandPick } from "./brand-pick";
import { GARMENT_TYPES, type GarmentType } from "./clothing-db";
import { completeLook, modestOk, occasionContext, outfitsUnlocked, similarOwned, sizeHint, suitsWeather, type StyleContext, type TempBand } from "./stylist";
import type { Category, ColorId, Item, Profile } from "./wardrobe";

// Colours that combine with almost anything, plus a few easy accents.
const IDEA_COLORS: ColorId[] = ["black", "white", "navy", "grey", "beige", "camel", "brown", "denim", "olive", "burgundy"];

export interface GapIdea {
    item: Item;
    /** New outfits it would make with the user's clothes that suit today's weather. */
    n: number;
    size: { size: string; fromBrand: boolean } | null;
    /** The user's own pieces that make a full outfit with it today. */
    pairs: Item[];
    /** The gap it fills for today's weather, e.g. "outer" when there's no warm coat. */
    fills?: Category;
    /** Brands to buy it from, best first. */
    brands: BrandPick[];
}

/**
 * The user already has this, or something close enough: the same kind of piece in
 * any colour, or a piece of the same category and colour that does the same job.
 */
function alreadyHas(cand: Item, items: Item[]): boolean {
    return items.some((i) => i.category === cand.category && (
        (i.type && i.type === cand.type)
        || (cand.category !== "accessory" && i.color === cand.color && Math.abs(i.warmth - cand.warmth) <= 1 && Math.abs(i.formality - cand.formality) <= 1)
    ));
}

const fitsWearer = (g: GarmentType, wear: Profile["wear"]) => g.for === "all" || wear === "all" || g.for === wear;

function candidate(g: GarmentType, color: ColorId): Item {
    return {
        id: `idea-${g.id}-${color}`, category: g.cat, type: g.id, color, material: g.material,
        warmth: g.warmth, formality: g.formality, longSleeves: g.longSleeves, longLength: g.longLength,
        wornDates: [], addedAt: "",
    };
}

/** What today's weather needs that the wardrobe can't cover yet. */
function weatherGaps(items: Item[], band: TempBand, modest: boolean): Set<Category> {
    const ok = items.filter((i) => modestOk(i, modest) && suitsWeather(i, band));
    const has = (c: Category) => ok.some((i) => i.category === c);
    const gaps = new Set<Category>();
    if (!has("dress") && !(has("top") && has("bottom"))) {
        if (!has("top")) gaps.add("top");
        if (!has("bottom")) gaps.add("bottom");
    }
    if ((band === "cold" || band === "cool") && !has("outer")) gaps.add("outer");
    if (!has("shoes")) gaps.add("shoes");
    if (band === "cold" && !has("socks")) gaps.add("socks");
    return gaps;
}

/**
 * Pieces to buy, best first. Each one suits today's weather and makes a complete
 * outfit with the user's own clothes (base, shoes, and a coat when it's cold).
 * One per garment type, at most two per category, with varied colours.
 */
export function gapIdeas(
    items: Item[],
    profile: Pick<Profile, "wear" | "modest" | "headwear" | "budget">,
    band: TempBand,
    limit = 12,
): GapIdea[] {
    if (!items.length) return [];
    const ctx: StyleContext = { band, ...occasionContext("everyday"), profile };
    const forToday = items.filter((i) => suitsWeather(i, band));
    const gaps = weatherGaps(items, band, profile.modest);
    const needsOuter = band === "cold" || band === "cool";

    // Cheap first pass: weather-appropriate pieces that combine with something today.
    const all: GapIdea[] = [];
    for (const g of GARMENT_TYPES) {
        if (!fitsWearer(g, profile.wear)) continue;
        if (g.cat === "headwear" && profile.headwear === "never") continue;
        for (const color of g.colors ?? IDEA_COLORS) {
            if (color === "denim" && g.material !== "denim") continue;
            // "Denim jeans" reads oddly: jeans and denim jackets already say denim.
            if (color === "denim" && /jeans|denim/.test(g.id)) continue;
            const item = candidate(g, color);
            if (!suitsWeather(item, band) || !modestOk(item, profile.modest) || similarOwned(item, items).length || alreadyHas(item, items)) continue;
            const n = outfitsUnlocked(item, forToday, profile.modest);
            if (n > 0 || gaps.has(item.category)) all.push({ item, n, size: null, pairs: [], brands: [], fills: gaps.has(item.category) ? item.category : undefined });
        }
    }

    // Greedy pick: fill today's gaps first, then most new outfits, with varied colours.
    // Each pick must make a full outfit with the user's clothes.
    const owned = (c: ColorId) => items.filter((i) => i.color === c).length;
    const picked: GapIdea[] = [];
    const usedTypes = new Set<string>();
    const perCat = new Map<string, number>();
    const usedColors = new Map<ColorId, number>();
    const rejected = new Set<string>();
    while (picked.length < limit) {
        let best: GapIdea | undefined;
        let bestScore = -Infinity;
        for (const idea of all) {
            const { id, type, category, color } = idea.item;
            if (rejected.has(id) || usedTypes.has(type!) || (perCat.get(category) ?? 0) >= (category === "accessory" ? 3 : 2)) continue;
            const score = (idea.fills ? 6 : 0) + Math.min(idea.n, 12) - owned(color) * 0.3 - (usedColors.get(color) ?? 0) * 1.5;
            if (score > bestScore) { bestScore = score; best = idea; }
        }
        if (!best) break;
        const look = completeLook(best.item, forToday, ctx);
        const lookCats = new Set(look?.items.map((i) => i.category));
        const hasBase = lookCats.has("dress") || (lookCats.has("top") && lookCats.has("bottom"));
        // A full outfit: a base, shoes, and a coat when it's cold, unless that piece is itself a gap we flag.
        const baseGap = best.fills === "top" || best.fills === "bottom";
        const complete = (!!look && hasBase || baseGap)
            && (lookCats.has("shoes") || gaps.has("shoes"))
            && (!needsOuter || lookCats.has("outer") || gaps.has("outer"));
        if (!complete) { rejected.add(best.item.id); continue; }

        const { type, category, color } = best.item;
        usedTypes.add(type!);
        perCat.set(category, (perCat.get(category) ?? 0) + 1);
        usedColors.set(color, (usedColors.get(color) ?? 0) + 1);
        const brands = pickBrands(best.item, items, profile);
        const withBrand = { ...best.item, brand: brands[0]?.brand.name };
        picked.push({
            ...best,
            item: withBrand,
            brands,
            size: sizeHint(withBrand, items),
            pairs: look ? look.items.filter((i) => i !== best!.item) : [],
        });
    }
    return picked;
}
