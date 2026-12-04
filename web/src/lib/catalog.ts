// Links out to real stores.

import { typeName } from "./clothing-db";
import { resellUrl, storeLinks, type Region } from "./regions";
import type { Item } from "./wardrobe";

/** Search words for a piece, e.g. "Zara black wool coat"; in Arabic, its Arabic name ("عباية سوداء"). */
export function searchQuery(item: Pick<Item, "type" | "color" | "category">, lang: "en" | "ar", brand?: string, arabicName?: string): string {
    if (lang === "ar" && arabicName) return [arabicName, brand].filter(Boolean).join(" ");
    const kind = typeName(item.type, "en") ?? item.category;
    const color = item.color === "lightblue" ? "light blue" : item.color === "multi" ? "" : item.color;
    return [brand, color, kind].filter(Boolean).join(" ");
}

/** Real stores in the user's region that sell this piece, best first. */
export const findInStores = (item: Pick<Item, "type" | "color" | "category">, region: Region, lang: "en" | "ar", budget: number, brand?: string, arabicName?: string) =>
    storeLinks(searchQuery(item, lang, brand, arabicName), region, lang, budget);

export const sellLink = (q: string, region: Region) => resellUrl(q, region);
