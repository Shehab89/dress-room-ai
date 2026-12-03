// Links out to real stores.

import { typeName } from "./clothing-db";
import type { Item } from "./wardrobe";

/** Google Shopping search for an item, capped at the user's budget per piece. */
export const findInStoresUrl = (item: Pick<Item, "type" | "color" | "category">, budget: number, brand?: string) => {
    const kind = typeName(item.type, "en") ?? item.category;
    const color = item.color === "lightblue" ? "light blue" : item.color === "multi" ? "" : item.color;
    const q = [brand, color, kind].filter(Boolean).join(" ");
    return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}&tbs=${encodeURIComponent(`mr:1,price:1,ppr_max:${budget}`)}`;
};

export const sellUrl = (q: string) => `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(q)}`;
