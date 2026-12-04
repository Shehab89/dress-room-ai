// Rule-based outfit engine. Runs entirely in the browser so suggestions are instant and private.

import { detailDescription, proportionScore } from "./details";
import {
    colorInfo, daysSince, OCCASION_FORMALITY,
    type Category, type ColorId, type Item, type Level, type Occasion, type Profile,
} from "./wardrobe";
import { garmentType, material, pattern } from "./clothing-db";
import { isTraditional } from "./brand-pick";

export type TempBand = "cold" | "cool" | "mild" | "hot";

export function tempBand(celsius: number): TempBand {
    if (celsius < 8) return "cold";
    if (celsius < 16) return "cool";
    if (celsius < 24) return "mild";
    return "hot";
}

export interface Outfit {
    items: Item[];
    score: number;
    /** Translation keys explaining the choice. */
    reasons: string[];
}

/** How the user wants to feel in the outfit. */
export type Mood = "comfortable" | "polished" | "standout" | "lowkey";
export const MOODS: Mood[] = ["comfortable", "polished", "standout", "lowkey"];

export type Setting = "indoor" | "outdoor" | "both";

export interface StyleContext {
    band: TempBand;
    /** Target dressiness for the occasion. */
    formality: Level;
    /** Translation key describing the occasion, e.g. "why.occasion.work". */
    purposeKey: string;
    mood?: Mood;
    setting?: Setting;
    profile: Pick<Profile, "modest" | "headwear"> & Partial<Pick<Profile, "shape">>;
}

export const occasionContext = (occasion: Occasion) => ({ formality: OCCASION_FORMALITY[occasion], purposeKey: `why.occasion.${occasion}` });

const isNeutral = (c: ColorId) => colorInfo(c).neutral;
/** Stripes, florals, prints…: these count as a statement, like a bright colour. */
const isBusy = (i: Item) => !!pattern(i.pattern)?.busy;

/** Whether an item is allowed under the user's coverage preference. */
export function modestOk(item: Item, modest: boolean): boolean {
    if (!modest) return true;
    if (item.category === "top" || item.category === "dress") return item.longSleeves && (item.category !== "dress" || item.longLength);
    if (item.category === "bottom") return item.longLength;
    return true;
}

function warmthScore(item: Item, band: TempBand): number {
    const ideal = { cold: 3, cool: 2, mild: 2, hot: 1 }[band];
    if (item.category === "shoes" || item.category === "headwear" || (item.category === "accessory" && item.warmth < 3)) return 0;
    return -Math.abs(item.warmth - ideal) * (band === "hot" || band === "cold" ? 2 : 1);
}

function formalityScore(item: Item, target: Level): number {
    const diff = item.formality - target;
    // Slightly overdressed is fine, underdressed for an event is not.
    return diff >= 0 ? -diff : diff * 2;
}

function freshness(item: Item): number {
    const d = daysSince(item.wornDates[0]);
    if (d === null) return 1;
    if (d < 2) return -3;
    if (d < 5) return -1;
    return Math.min(2, d / 7);
}

/** Penalise more than one strong colour. */
export function colorHarmony(colors: ColorId[]): number {
    const accents = new Set(colors.filter((c) => !isNeutral(c)));
    if (accents.size <= 1) return 1;
    return -2 * (accents.size - 1);
}

/** Basic compatibility check used when counting possible outfits. */
export function compatible(a: Item, b: Item): boolean {
    if (Math.abs(a.formality - b.formality) > 1) return false;
    if (isBusy(a) && isBusy(b)) return false;
    return colorHarmony([a.color, b.color]) > 0;
}

function moodScore(item: Item, ctx: StyleContext): number {
    switch (ctx.mood) {
        case "comfortable":
            // Relaxed shoes and softer pieces; never go stiff unless the occasion demands it.
            return (item.category === "shoes" && item.formality === 1 ? 1.5 : 0) - (item.formality > ctx.formality ? 1 : 0);
        case "polished":
            return item.formality >= ctx.formality ? 0.8 : -0.8;
        default:
            return 0;
    }
}

function itemScore(item: Item, ctx: StyleContext): number {
    return warmthScore(item, ctx.band) + formalityScore(item, ctx.formality) + freshness(item) + moodScore(item, ctx);
}

/** Colour scoring for the whole outfit, adjusted for "stand out" and "low-key". */
function outfitColorScore(colors: ColorId[], mood?: Mood): number {
    const accents = new Set(colors.filter((c) => !isNeutral(c))).size;
    if (mood === "standout") return accents === 1 ? 3 : accents === 0 ? -1 : colorHarmony(colors);
    if (mood === "lowkey") return accents === 0 ? 2.5 : -1.5 * accents;
    return colorHarmony(colors) * 1.5;
}

// Small deterministic random so "Shuffle" gives a different but stable result.
function jitter(seed: number, id: string): number {
    let h = seed * 2654435761;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 2246822519);
    return ((h >>> 0) % 1000) / 1000;
}

function pickBest(pool: Item[], base: Item[], ctx: StyleContext, seed: number): Item | undefined {
    let best: Item | undefined;
    let bestScore = -Infinity;
    for (const it of pool) {
        const s = itemScore(it, ctx) + colorHarmony([...base.map((b) => b.color), it.color]) + jitter(seed, it.id) * 0.6;
        if (s > bestScore) { bestScore = s; best = it; }
    }
    return best;
}

/** Shoes worn without socks. */
const OPEN_SHOES = new Set(["sandals", "arabic-sandals", "slides", "flip-flops", "heels", "block-heels", "kitten-heels", "mules", "wedges", "ballet-flats", "espadrilles", "platform-shoes", "slippers"]);

/**
 * Every outfit the wardrobe can make for this context, best first.
 * With `must`, only outfits that include that item (used to show a shop idea as a full look).
 */
function rankOutfits(items: Item[], ctx: StyleContext, seed = 0, must?: Item): Outfit[] {
    const ok = items.filter((i) => modestOk(i, ctx.profile.modest));
    // Weather first: only pieces right for today, unless the wardrobe has none in that category.
    const fit = (pool: Item[]) => {
        const good = pool.filter((i) => i === must || suitsWeather(i, ctx.band));
        return good.length ? good : pool;
    };
    const by = (c: Category) => (must?.category === c ? [must] : fit(ok.filter((i) => i.category === c)));
    let tops = by("top"), bottoms = by("bottom"), dresses = must && must.category !== "dress" ? fit(ok.filter((i) => i.category === "dress")) : by("dress");
    // Don't fall back to a summer base when another base suits the weather.
    const goodBase = (b: Item) => b === must || suitsWeather(b, ctx.band);
    const anyGoodBase = dresses.some(goodBase) || (tops.some(goodBase) && bottoms.some(goodBase));
    if (anyGoodBase) { tops = tops.filter(goodBase); bottoms = bottoms.filter(goodBase); dresses = dresses.filter(goodBase); }
    const outers = by("outer"), shoes = by("shoes"), socks = by("socks"), headwear = by("headwear"), accessories = by("accessory");

    let bases: Item[][] = [...dresses.map((d) => [d])];
    for (const t of tops) for (const b of bottoms) bases.push([t, b]);
    // A must-have top/bottom/dress only appears in its own bases.
    if (must && (must.category === "top" || must.category === "bottom" || must.category === "dress")) bases = bases.filter((b) => b.includes(must));

    const needsOuter = ctx.band === "cold" || ctx.band === "cool";
    const outfits: Outfit[] = bases.map((base) => {
        const chosen = [...base];
        if (needsOuter || (ctx.band === "mild" && ctx.formality >= 2) || must?.category === "outer") {
            const o = pickBest(outers, chosen, ctx, seed);
            if (o && (needsOuter || itemScore(o, ctx) > -1)) chosen.push(o);
        }
        const sh = pickBest(shoes, chosen, ctx, seed);
        if (sh) chosen.push(sh);
        // Socks only with closed shoes.
        if (sh && !OPEN_SHOES.has(sh.type ?? "")) {
            const so = pickBest(socks, chosen, ctx, seed);
            if (so) chosen.push(so);
        }
        if (must?.category === "headwear" || ctx.profile.headwear === "always" || (ctx.profile.headwear === "cold" && ctx.band === "cold")) {
            const h = pickBest(headwear, chosen, ctx, seed);
            if (h) chosen.push(h);
        }
        // One finishing accessory (watch, belt, bag…) when it suits the look.
        const a = pickBest(accessories.filter((x) => suitsWeather(x, ctx.band)), chosen, ctx, seed);
        if (a && (must?.category === "accessory" || itemScore(a, ctx) > -1)) chosen.push(a);

        let score = chosen.reduce((s, i) => s + itemScore(i, ctx), 0) / chosen.length;
        score += outfitColorScore(chosen.map((i) => i.color), ctx.mood);
        if (base.length === 2 && Math.abs(base[0].formality - base[1].formality) > 1) score -= 2;
        // Proportions: oversized over wide reads sloppy (unless the look is streetwear); one fitted half balances the other.
        score += proportionScore(base) * (ctx.mood === "comfortable" ? 0.3 : 1);
        // Eid, Ramadan and weddings: traditional dress, when they own it, is the natural first choice.
        if (/\.(eid|ramadan|wedding)$/.test(ctx.purposeKey) && base.some((b) => isTraditional(b.type))) score += 2.5;
        if (needsOuter && !chosen.some((i) => i.category === "outer")) score -= 2;
        const busy = chosen.filter(isBusy).length;
        if (busy > 1) score -= 2.5;
        if (busy && ctx.mood === "lowkey") score -= 1;
        if (busy === 1 && ctx.mood === "standout") score += 1;
        score += jitter(seed, base.map((b) => b.id).join()) * 1.2;

        const reasons: string[] = [];
        if (ctx.band === "cold") reasons.push("why.cold");
        else if (ctx.band === "cool") reasons.push("why.cool");
        else if (ctx.band === "hot") reasons.push("why.hot");
        else reasons.push("why.mild");
        reasons.push(ctx.purposeKey);
        const accentCount = chosen.filter((i) => !isNeutral(i.color)).length;
        if (ctx.mood === "standout") reasons.push(accentCount ? "why.mood.standout" : "why.mood.standoutNone");
        else if (ctx.mood === "lowkey") reasons.push(accentCount ? "why.mood.lowkeyAccent" : "why.mood.lowkey");
        else if (ctx.mood) reasons.push(`why.mood.${ctx.mood}`);
        if (ctx.setting === "indoor" && needsOuter) reasons.push("why.indoor");
        if (ctx.setting === "outdoor" && ctx.band !== "hot") reasons.push("why.outdoor");
        const accents = chosen.filter((i) => !isNeutral(i.color));
        if (ctx.mood !== "standout" && ctx.mood !== "lowkey") reasons.push(accents.length === 0 ? "why.allNeutral" : "why.oneAccent");
        if (chosen.some((i) => i.wornDates.length === 0 || (daysSince(i.wornDates[0]) ?? 0) > 14)) reasons.push("why.fresh");
        if (ctx.profile.modest) reasons.push("why.coverage");

        return { items: chosen, score, reasons };
    });

    outfits.sort((a, b) => b.score - a.score);
    return must ? outfits.filter((o) => o.items.includes(must)) : outfits;
}

export function suggestOutfits(items: Item[], ctx: StyleContext, seed = 0, limit = 5): Outfit[] {
    const outfits = rankOutfits(items, ctx, seed);

    // Keep the options genuinely different: each new option must change at least two pieces.
    const picked: Outfit[] = [];
    for (const o of outfits) {
        if (picked.length >= limit) break;
        const ids = new Set(o.items.map((i) => i.id));
        const differs = (p: Outfit) => {
            const pIds = new Set(p.items.map((i) => i.id));
            return p.items.filter((i) => !ids.has(i.id)).length + o.items.filter((i) => !pIds.has(i.id)).length;
        };
        if (picked.every((p) => differs(p) >= 3)) picked.push(o);
    }
    return picked;
}

/** The best full outfit the user could wear with `candidate` (a piece they don't own yet). */
export function completeLook(candidate: Item, items: Item[], ctx: StyleContext): Outfit | undefined {
    return rankOutfits([...items, candidate], ctx, 0, candidate)[0];
}

/** Whether a piece is right for this weather on its own (not too warm, not too light). */
export function suitsWeather(item: Item, band: TempBand): boolean {
    if (item.category === "shoes") {
        const open = OPEN_SHOES.has(item.type ?? "");
        return band === "hot" ? item.warmth <= 2 : band === "cold" ? !open : !(open && band === "cool");
    }
    if (item.category === "socks") return band === "cold" ? item.warmth >= 2 : band !== "hot" || item.warmth === 1;
    if (item.category === "accessory") return item.warmth < 3 || band === "cold" || band === "cool";
    // A shemagh or ghutra is worn all year round.
    if (item.category === "headwear" && isTraditional(item.type)) return true;
    if (item.category === "headwear") return band === "cold" ? item.warmth >= 2 : band === "hot" ? item.warmth === 1 : true;
    if (item.category === "outer") return band === "cold" ? item.warmth === 3 : band === "cool" ? item.warmth >= 2 : band === "mild" ? item.warmth <= 2 : false;
    const ideal = { cold: 3, cool: 2, mild: 2, hot: 1 }[band];
    if ((band === "cold" || band === "cool") && item.category === "bottom" && !item.longLength) return false;
    if (band === "cold" && (item.category === "top" || item.category === "dress") && !item.longSleeves && item.warmth < 2) return false;
    return Math.abs(item.warmth - ideal) <= (band === "cold" ? 1 : band === "hot" ? 0 : 1);
}

/** Today's season from the month, for when no city is set (northern hemisphere). */
export function seasonBand(date = new Date(), lat?: number): TempBand {
    const m = date.getMonth();
    // The Gulf, Egypt and North Africa: mild winters, hot the rest of the year.
    if (lat !== undefined && Math.abs(lat) < 32) return m >= 10 || m <= 2 ? "mild" : "hot";
    return m === 11 || m <= 1 ? "cold" : m <= 3 || m >= 9 ? "cool" : m === 4 || m === 8 ? "mild" : "hot";
}

/** What's missing for the stylist to work at all. */
export function missingBasics(items: Item[], modest: boolean): Category[] {
    const ok = items.filter((i) => modestOk(i, modest));
    const has = (c: Category) => ok.some((i) => i.category === c);
    const missing: Category[] = [];
    if (!has("dress") && !(has("top") && has("bottom"))) {
        if (!has("top")) missing.push("top");
        if (!has("bottom")) missing.push("bottom");
    }
    return missing;
}

/** How many new outfit bases a (shop) item would create with the current wardrobe. */
export function outfitsUnlocked(candidate: Item, items: Item[], modest: boolean): number {
    const ok = items.filter((i) => modestOk(i, modest));
    const tops = ok.filter((i) => i.category === "top");
    const bottoms = ok.filter((i) => i.category === "bottom");
    const dresses = ok.filter((i) => i.category === "dress");
    const bases: Item[][] = [...dresses.map((d) => [d])];
    for (const t of tops) for (const b of bottoms) if (compatible(t, b)) bases.push([t, b]);

    switch (candidate.category) {
        case "top": return bottoms.filter((b) => compatible(candidate, b)).length;
        case "bottom": return tops.filter((t) => compatible(candidate, t)).length;
        case "dress": return 1;
        default:
            // Layers, shoes and scarves combine with every compatible base.
            return bases.filter((base) => base.every((b) => compatible(candidate, b))).length;
    }
}

/** Items the user already owns that are basically the same thing. */
export function similarOwned(candidate: Item, items: Item[]): Item[] {
    return items.filter((i) => i.category === candidate.category && i.color === candidate.color
        && (!i.type || !candidate.type || i.type === candidate.type));
}

/** The user's usual size for a brand, or for the category across brands. */
export function sizeHint(candidate: Item, items: Item[]): { size: string; fromBrand: boolean } | null {
    // Coats and dresses follow the top size, socks the shoe size, when none are sized yet.
    const near: Partial<Record<Category, Category>> = { dress: "top", outer: "top", socks: "shoes" };
    let sized = items.filter((i) => i.size && i.category === candidate.category);
    if (!sized.length && near[candidate.category]) sized = items.filter((i) => i.size && i.category === near[candidate.category]);
    const sameBrand = sized.filter((i) => i.brand && candidate.brand && i.brand.toLowerCase() === candidate.brand.toLowerCase());
    const pool = sameBrand.length ? sameBrand : sized;
    if (!pool.length) return null;
    const counts = new Map<string, number>();
    for (const i of pool) counts.set(i.size!, (counts.get(i.size!) ?? 0) + 1);
    const size = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    return { size, fromBrand: sameBrand.length > 0 };
}

/** Items not worn for a long time: candidates to sell. */
export function unworn(items: Item[], days = 60): Item[] {
    return items.filter((i) => {
        const ref = i.wornDates[0] ?? i.addedAt;
        return (daysSince(ref) ?? 0) >= days;
    });
}

/** Plain-English description used for the AI preview prompt. */
export function describe(item: Item): string {
    const names: Record<Category, string> = {
        top: item.longSleeves ? "long-sleeved top" : "short-sleeved top",
        bottom: item.longLength ? "full-length trousers" : "shorts",
        dress: item.longLength ? "long dress" : "dress",
        outer: item.warmth === 3 ? "warm coat" : "light jacket",
        shoes: "shoes",
        socks: "socks",
        headwear: "scarf or head covering",
        accessory: "accessory",
    };
    const kind = garmentType(item.type)?.en.toLowerCase() ?? names[item.category];
    const extras = [pattern(item.pattern)?.en.toLowerCase(), material(item.material)?.en.toLowerCase()].filter(Boolean).join(" ");
    const color = item.color === "multi" ? "multicoloured" : item.color === "lightblue" ? "light blue" : item.color;
    const details = detailDescription(item);
    const what = `${color}${extras ? ` ${extras}` : ""} ${kind}${details ? ` (${details})` : ""}`;
    return item.name ? `${what} ("${item.name}")` : what;
}
