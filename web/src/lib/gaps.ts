// "Fill the gaps": which piece to buy next. Every idea suits today's weather and
// completes a full outfit with what the user already owns. Ideas come from the
// clothing database (type + colour), not from a product list, and "Find in
// stores" searches real shops.

import { isTraditional, pickBrands, type BrandPick } from "./brand-pick";
import { GARMENT_TYPES, type GarmentType } from "./clothing-db";
import { detailOf, idealFit, proportionScore } from "./details";
import { colorHarmony, completeLook, modestOk, occasionContext, outfitsUnlocked, similarOwned, sizeHint, suggestOutfits, suitsWeather, type Mood, type StyleContext, type TempBand } from "./stylist";
import { colorInfo, type Category, type ColorId, type Item, type Occasion, type Profile } from "./wardrobe";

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
    /** What one of the user's own outfits is missing, when the idea completes it. */
    missing?: Slot;
    /** The owned piece it replaces, when that piece lets the outfit down. */
    replaces?: Item;
    /** The stylist's reasoning: colour, material, weather and occasion. */
    notes: StylistNote[];
}

/** What an outfit lacks to be perfect. */
export type Slot = "outer" | "shoes" | "socks" | "upgrade" | "accessory";

/** One line of stylist advice, as a translation key plus what it talks about. */
export interface StylistNote {
    key: string;
    color?: ColorId;
    material?: string;
    with?: Item[];
    piece?: Item;
    /** A fit id (lib/details.ts), for "go for a wide-leg cut". */
    fit?: string;
}

type ShopProfile = Pick<Profile, "wear" | "modest" | "headwear" | "budget" | "traditional" | "shape">;

// Fabrics a stylist picks for each kind of weather, and ones to avoid.
const GOOD_FABRIC: Record<TempBand, string[]> = {
    cold: ["wool", "cashmere", "fleece", "down", "knit", "leather", "suede"],
    cool: ["wool", "knit", "denim", "cotton", "leather", "suede", "cashmere"],
    mild: ["cotton", "denim", "jersey", "viscose", "knit", "linen"],
    hot: ["linen", "cotton", "chiffon", "viscose", "silk"],
};
const BAD_FABRIC: Record<TempBand, string[]> = {
    cold: ["linen", "chiffon", "mesh"],
    cool: ["linen", "chiffon"],
    mild: ["down", "fleece"],
    hot: ["wool", "fleece", "down", "knit", "cashmere", "suede"],
};
// Shoes and accessories don't make you warm or cool much, so fabric matters less there.
const fabricMatters = (c: Category) => c !== "shoes" && c !== "accessory";
function fabricScore(item: Item, band: TempBand): number {
    if (!item.material || !fabricMatters(item.category)) return 0;
    if (GOOD_FABRIC[band].includes(item.material)) return 1.5;
    if (BAD_FABRIC[band].includes(item.material)) return -3;
    return 0;
}

const neutral = (c: ColorId) => colorInfo(c).neutral;

/** How well a colour finishes an outfit, given the mood the user wants. */
function colorFit(color: ColorId, others: ColorId[], mood?: Mood): number {
    const accents = new Set(others.filter((c) => !neutral(c)));
    const withIt = colorHarmony([...others, color]) * 2;
    if (mood === "lowkey") return withIt + (neutral(color) ? 2 : -3);
    // Stand out: one strong colour against neutrals is the classic stylist move.
    if (mood === "standout") return withIt + (!neutral(color) && accents.size === 0 ? 3 : neutral(color) && accents.size === 0 ? -1 : 0);
    // Echo a colour already in the look, or stay neutral; a second accent clashes.
    return withIt + (others.includes(color) && !neutral(color) ? 0.5 : 0);
}

/** The stylist's reasons for a piece in a look: colour, fabric, weather, occasion. */
function stylistNotes(item: Item, pairs: Item[], ctx: StyleContext): StylistNote[] {
    const notes: StylistNote[] = [];
    const others = pairs.map((p) => p.color);
    const accentsElsewhere = pairs.filter((p) => !neutral(p.color));
    const show = pairs.filter((p) => p.category !== "socks").slice(0, 3);
    if (!neutral(item.color) && accentsElsewhere.length === 0) notes.push({ key: "stylist.color.accent", color: item.color, with: show });
    else if (!neutral(item.color) && others.includes(item.color)) notes.push({ key: "stylist.color.echo", color: item.color, with: pairs.filter((p) => p.color === item.color) });
    else if (neutral(item.color) && accentsElsewhere.length) notes.push({ key: "stylist.color.calm", color: item.color, with: accentsElsewhere.slice(0, 2) });
    else notes.push({ key: "stylist.color.neutral", color: item.color, with: show });
    if (item.material && fabricMatters(item.category) && GOOD_FABRIC[ctx.band].includes(item.material)) notes.push({ key: `stylist.fabric.${ctx.band}`, material: item.material });
    const fit = detailOf(item, "fit");
    if (fit && fit === idealFit(item, ctx.profile)) notes.push({ key: "stylist.fit.shape", fit });
    else if (fit && proportionScore([item, ...pairs]) > 0) {
        const other = pairs.find((p) => (p.category === "top" || p.category === "bottom") && p.category !== item.category);
        if (other) notes.push({ key: "stylist.fit.balance", fit, with: [other] });
    }
    notes.push({ key: ctx.purposeKey });
    return notes;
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
/** Keep suggestions general: traditional dress only for people who already own some. */
const suggestable = (g: GarmentType, items: Item[], profile: ShopProfile) =>
    !isTraditional(g.id) || !!profile.traditional || items.some((i) => isTraditional(i.type));

/** A piece to suggest, in the fit a stylist would pick for the user's body shape. */
function candidate(g: GarmentType, color: ColorId, profile?: Pick<Profile, "shape">): Item {
    return {
        id: `idea-${g.id}-${color}`, category: g.cat, type: g.id, color, material: g.material,
        warmth: g.warmth, formality: g.formality, longSleeves: g.longSleeves, longLength: g.longLength,
        fit: profile ? idealFit({ category: g.cat, type: g.id }, profile) : undefined,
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
    profile: ShopProfile,
    band: TempBand,
    limit = 12,
    occasion: Occasion = "everyday",
    mood?: Mood,
): GapIdea[] {
    if (!items.length) return [];
    const ctx: StyleContext = { band, ...occasionContext(occasion), mood, profile };
    const forToday = items.filter((i) => suitsWeather(i, band));
    const gaps = weatherGaps(items, band, profile.modest);
    const needsOuter = band === "cold" || band === "cool";

    // Cheap first pass: weather-appropriate pieces that combine with something today.
    const all: GapIdea[] = [];
    for (const g of GARMENT_TYPES) {
        if (!fitsWearer(g, profile.wear) || !suggestable(g, items, profile)) continue;
        if (g.cat === "headwear" && profile.headwear === "never") continue;
        for (const color of g.colors ?? IDEA_COLORS) {
            if (color === "denim" && g.material !== "denim") continue;
            // "Denim jeans" reads oddly: jeans and denim jackets already say denim.
            if (color === "denim" && /jeans|denim/.test(g.id)) continue;
            const item = candidate(g, color, profile);
            if (Math.abs(item.formality - ctx.formality) > 1 && item.category !== "socks") continue;
            if (fabricScore(item, band) < 0) continue;
            if (mood === "lowkey" && !neutral(color)) continue;
            if (!suitsWeather(item, band) || !modestOk(item, profile.modest) || similarOwned(item, items).length || alreadyHas(item, items)) continue;
            const n = outfitsUnlocked(item, forToday, profile.modest);
            if (n > 0 || gaps.has(item.category)) all.push({ item, n, size: null, pairs: [], brands: [], notes: [], fills: gaps.has(item.category) ? item.category : undefined });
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
            const score = (idea.fills ? 6 : 0) + Math.min(idea.n, 12) - owned(color) * 0.3 - (usedColors.get(color) ?? 0) * 1.5
                + fabricScore(idea.item, band) - Math.abs(idea.item.formality - ctx.formality) * 1.5
                + (mood === "standout" && !neutral(color) ? 2 : 0);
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
        const pairs = look ? look.items.filter((i) => i !== best!.item) : [];
        picked.push({
            ...best,
            item: withBrand,
            brands,
            size: sizeHint(withBrand, items),
            pairs,
            notes: stylistNotes(withBrand, pairs, ctx),
        });
    }
    return picked;
}

// What a stylist pairs with a thobe or kandura (men) or an abaya (women): leather sandals or
// loafers rather than trainers, a watch, and a shemagh or ghutra in cooler weather.
const WITH_TRADITIONAL = new Set(["arabic-sandals", "loafers", "leather-sandals", "watch", "shemagh", "ghutra", "bisht", "ballet-flats", "block-heels", "mules", "handbag", "clutch"]);
function traditionalPairing(item: Item, rest: Item[]): number {
    if (!rest.some((i) => isTraditional(i.type))) return 0;
    if (WITH_TRADITIONAL.has(item.type ?? "")) return 3;
    return item.category === "shoes" && /sneaker|trainer|running|boot/.test(item.type ?? "") ? -3 : 0;
}

/** Everything this outfit lacks to be perfect, most important first, with the piece each would replace. */
function whatsMissing(o: Item[], ctx: StyleContext, items: Item[]): { slot: Slot; weak?: Item }[] {
    const has = (c: Category) => o.some((i) => i.category === c);
    const gaps: { slot: Slot; weak?: Item }[] = [];
    if ((ctx.band === "cold" || ctx.band === "cool") && !has("outer")) gaps.push({ slot: "outer" });
    if (!has("shoes")) gaps.push({ slot: "shoes" });
    if (ctx.band === "cold" && !has("socks") && !items.some((i) => i.category === "socks")) gaps.push({ slot: "socks" });
    // A piece too casual for the occasion, or wrong for the weather, lets the whole look down.
    for (const i of o) {
        if (i.category !== "socks" && (ctx.formality - i.formality >= 2 || !suitsWeather(i, ctx.band) || fabricScore(i, ctx.band) < 0)) gaps.push({ slot: "upgrade", weak: i });
    }
    if (!has("accessory")) gaps.push({ slot: "accessory" });
    return gaps;
}

/**
 * Stylist mode: take the user's best outfits for this weather, occasion and mood,
 * and say what each one is missing to be perfect (a coat, the right shoes, a
 * better piece for the occasion, or a finishing accessory), with the piece that
 * completes it in a colour and fabric that suit the look and the weather.
 */
export function completeOutfitIdeas(
    items: Item[],
    profile: ShopProfile,
    band: TempBand,
    occasion: Occasion,
    mood?: Mood,
    limit = 6,
): GapIdea[] {
    return completeOutfitIdeasFor(items, profile, { band, ...occasionContext(occasion), mood, profile }, limit);
}

/** Same as completeOutfitIdeas, for a full style context (an event from Plans). */
export function completeOutfitIdeasFor(items: Item[], profile: ShopProfile, ctx: StyleContext, limit = 3): GapIdea[] {
    if (!items.length) return [];
    const { band, mood } = ctx;
    const outfits = suggestOutfits(items, ctx, 0, limit + 2);
    const ideas: GapIdea[] = [];
    const usedTypes = new Set<string>();
    const usedSlots = new Map<string, number>();
    const usedColors = new Map<ColorId, number>();
    for (const o of outfits) for (const gap of whatsMissing(o.items, ctx, items)) {
        if (ideas.length >= limit) break;
        // The same gap shows up in many outfits: say it once.
        const slotKey = gap.weak ? `upgrade-${gap.weak.id}` : gap.slot;
        if (usedSlots.has(slotKey)) continue;
        const cat: Category = gap.slot === "upgrade" ? gap.weak!.category : gap.slot;
        const rest = o.items.filter((i) => i !== gap.weak);
        const restColors = rest.map((i) => i.color);
        let best: Item | undefined;
        let bestScore = -Infinity;
        for (const g of GARMENT_TYPES) {
            if (g.cat !== cat || !fitsWearer(g, profile.wear) || !suggestable(g, items, profile) || usedTypes.has(g.id)) continue;
            for (const color of g.colors ?? IDEA_COLORS) {
                if (color === "denim" && (g.material !== "denim" || /jeans|denim/.test(g.id))) continue;
                const item = candidate(g, color, profile);
                const off = Math.abs(item.formality - ctx.formality);
                if (off > 1 && cat !== "socks") continue;
                if (!suitsWeather(item, band) || !modestOk(item, profile.modest) || fabricScore(item, band) < 0) continue;
                if (alreadyHas(item, items) || similarOwned(item, items).length) continue;
                if (gap.weak && ctx.formality - gap.weak.formality >= 2 && item.formality <= gap.weak.formality) continue;
                const score = colorFit(color, restColors, mood) + fabricScore(item, band) - off * 1.5 + traditionalPairing(item, rest)
                    + (outfitsUnlocked(item, items, profile.modest) > 0 ? 0.5 : 0) - IDEA_COLORS.indexOf(color) * 0.02
                    - (usedColors.get(color) ?? 0) * 1.2;
                if (score > bestScore) { bestScore = score; best = item; }
            }
        }
        if (!best) continue;
        usedTypes.add(best.type!);
        usedSlots.set(slotKey, (usedSlots.get(slotKey) ?? 0) + 1);
        usedColors.set(best.color, (usedColors.get(best.color) ?? 0) + 1);
        const brands = pickBrands(best, items, profile);
        const withBrand = { ...best, brand: brands[0]?.brand.name };
        const notes: StylistNote[] = [
            gap.weak
                ? { key: ctx.formality - gap.weak.formality >= 2 ? "stylist.upgrade.formal" : "stylist.upgrade.weather", piece: gap.weak }
                : { key: `stylist.missing.${gap.slot}` },
            ...stylistNotes(withBrand, rest, ctx),
        ];
        ideas.push({
            item: withBrand, n: outfitsUnlocked(best, items, profile.modest), size: sizeHint(withBrand, items),
            pairs: rest, brands, missing: gap.slot, replaces: gap.weak, notes,
        });
    }
    return ideas;
}
