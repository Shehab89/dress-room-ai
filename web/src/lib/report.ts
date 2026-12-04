// "Your wardrobe this year": a shareable summary, like a year-in-review.

import type { ColorId, Item } from "./wardrobe";

export interface WardrobeReport {
    year: number;
    items: number;
    /** Times anything was worn this year (one per piece per day). */
    wears: number;
    mostWorn?: { item: Item; n: number };
    /** Lowest cost per wear among pieces with a price and at least one wear. */
    bestValue?: { item: Item; perWear: number };
    neverWorn: number;
    topColor?: { color: ColorId; share: number };
    /** What the priced pieces cost, in euros. */
    spent: number;
}

export const wearsThisYear = (i: Item, year: number) => i.wornDates.filter((d) => d.startsWith(String(year))).length;

/** Price divided by every time it was worn; null until both are known. */
export const costPerWear = (i: Item): number | null => (i.price && i.wornDates.length ? i.price / i.wornDates.length : null);

export function wardrobeReport(items: Item[], now = new Date()): WardrobeReport {
    const year = now.getFullYear();
    const counts = items.map((item) => ({ item, n: wearsThisYear(item, year) }));
    const mostWorn = counts.filter((c) => c.n > 0).sort((a, b) => b.n - a.n)[0];
    const valued = items.map((item) => ({ item, perWear: costPerWear(item) })).filter((v): v is { item: Item; perWear: number } => v.perWear !== null);
    const bestValue = valued.sort((a, b) => a.perWear - b.perWear)[0];
    const byColor = new Map<ColorId, number>();
    for (const i of items) byColor.set(i.color, (byColor.get(i.color) ?? 0) + 1);
    const [color, n] = [...byColor.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    return {
        year,
        items: items.length,
        wears: counts.reduce((s, c) => s + c.n, 0),
        mostWorn,
        bestValue,
        neverWorn: items.filter((i) => i.wornDates.length === 0).length,
        topColor: color ? { color, share: Math.round(((n ?? 0) / items.length) * 100) } : undefined,
        spent: items.reduce((s, i) => s + (i.price ?? 0), 0),
    };
}
