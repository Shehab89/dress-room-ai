// Links out to real stores.

import { arabicColorFor, typeName } from "./clothing-db";
import { REGION_INFO, resellUrl, storeLinks, type Region } from "./regions";
import { queryFor } from "./store-query";
import type { Item } from "./wardrobe";

/** Real stores in the user's region that sell this piece, best first. Each store is
 * searched in its own language (English for Namshi/noon, Dutch or German for Zalando). */
export const findInStores = (item: Pick<Item, "type" | "color" | "category" | "fit" | "details">, region: Region, budget: number, brand?: string) =>
    storeLinks((lang) => queryFor(item, lang, brand), region, budget);

/** Where to sell a piece, searched in that site's main language: Arabic on Haraj and
 * OpenSooq, English on dubizzle, the local language on Vinted. */
export function sellLink(item: Pick<Item, "type" | "color" | "category" | "fit" | "details">, region: Region) {
    const site = REGION_INFO[region].resell;
    const q = site === "haraj" || site === "opensooq" ? [typeName(item.type, "ar"), arabicColorFor(item.type, item.color)].filter(Boolean).join(" ") || queryFor(item, "en")
        : site === "vinted" && region === "de" ? queryFor(item, "de")
        : site === "vinted" && (region === "nl" || region === "be") ? queryFor(item, "nl")
        : queryFor(item, "en");
    return resellUrl(q, region);
}
