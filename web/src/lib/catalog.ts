// Demo shop catalogue and sample wardrobe.
// Prices are examples until live store feeds (e.g. affiliate product feeds) are connected.

import type { Item } from "./wardrobe";

export interface ShopItem extends Item {
    brand: string;
    name: string;
    price: number; // EUR
}

const base = { wornDates: [] as string[], addedAt: "2026-01-01" };

export const CATALOG: ShopItem[] = [
    { ...base, id: "s1", category: "outer", color: "yellow", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Zara", name: "Padded winter jacket", price: 40 },
    { ...base, id: "s2", category: "outer", color: "camel", warmth: 3, formality: 3, longSleeves: true, longLength: false, brand: "Mango", name: "Wool-blend long coat", price: 90 },
    { ...base, id: "s3", category: "top", color: "white", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "COS", name: "Relaxed poplin shirt", price: 45 },
    { ...base, id: "s4", category: "top", color: "beige", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Merino crew-neck jumper", price: 40 },
    { ...base, id: "s5", category: "bottom", color: "black", warmth: 2, formality: 2, longSleeves: false, longLength: true, brand: "Zara", name: "Wide-leg trousers", price: 30 },
    { ...base, id: "s6", category: "bottom", color: "denim", warmth: 2, formality: 1, longSleeves: false, longLength: true, brand: "H&M", name: "Straight-leg jeans", price: 25 },
    { ...base, id: "s7", category: "dress", color: "burgundy", warmth: 2, formality: 3, longSleeves: true, longLength: true, brand: "Modanisa", name: "Satin maxi dress", price: 55 },
    { ...base, id: "s8", category: "dress", color: "olive", warmth: 2, formality: 1, longSleeves: true, longLength: true, brand: "H&M", name: "Shirt dress", price: 35 },
    { ...base, id: "s9", category: "shoes", color: "white", warmth: 2, formality: 1, longSleeves: false, longLength: false, brand: "Adidas", name: "Leather sneakers", price: 60 },
    { ...base, id: "s10", category: "shoes", color: "black", warmth: 2, formality: 3, longSleeves: false, longLength: false, brand: "Mango", name: "Block-heel loafers", price: 50 },
    { ...base, id: "s11", category: "hijab", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false, brand: "Modanisa", name: "Jersey hijab", price: 12 },
    { ...base, id: "s12", category: "hijab", color: "navy", warmth: 1, formality: 3, longSleeves: false, longLength: false, brand: "Modanisa", name: "Chiffon hijab", price: 14 },
    { ...base, id: "s13", category: "top", color: "pink", warmth: 1, formality: 1, longSleeves: false, longLength: false, brand: "H&M", name: "Cotton T-shirt", price: 10 },
    { ...base, id: "s14", category: "outer", color: "navy", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Light trench coat", price: 70 },
];

export const findInStoresUrl = (item: ShopItem) =>
    `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${item.brand} ${item.name}`)}`;

export const sellUrl = (q: string) => `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(q)}`;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

/** A small starter wardrobe so people can see the stylist work before adding their own clothes. */
const AR_NAMES: Record<string, string> = {
    d1: "قميص أبيض", d2: "كنزة رمادية", d3: "بلوزة كحلية", d4: "تيشيرت أخضر", d5: "بنطلون أسود", d6: "جينز أزرق",
    d7: "بنطلون بيج واسع", d8: "فستان كحلي طويل", d9: "معطف صوف أسود", d10: "جاكيت جينز", d11: "حذاء رياضي أبيض",
    d12: "بوت أسود قصير", d13: "حجاب جيرسيه رمادي", d14: "حجاب شيفون بيج",
};

export function sampleWardrobe(lang: "en" | "ar" = "en"): Item[] {
    const s = (p: Partial<Item> & Pick<Item, "id" | "category" | "color">): Item => ({
        warmth: 2, formality: 1, longSleeves: true, longLength: true, wornDates: [], addedAt: daysAgo(120), ...p,
    });
    const items = [
        s({ id: "d1", category: "top", color: "white", formality: 2, name: "White shirt", brand: "Zara", size: "M", wornDates: [daysAgo(3)] }),
        s({ id: "d2", category: "top", color: "grey", warmth: 3, name: "Grey jumper", brand: "Uniqlo", size: "M", wornDates: [daysAgo(9)] }),
        s({ id: "d3", category: "top", color: "navy", formality: 2, name: "Navy blouse", brand: "Mango", size: "S" }),
        s({ id: "d4", category: "top", color: "green", warmth: 1, longSleeves: false, name: "Green T-shirt", brand: "H&M", size: "M", wornDates: [daysAgo(20)] }),
        s({ id: "d5", category: "bottom", color: "black", formality: 2, name: "Black trousers", brand: "Zara", size: "40", wornDates: [daysAgo(1)] }),
        s({ id: "d6", category: "bottom", color: "denim", name: "Blue jeans", brand: "Levi's", size: "29" }),
        s({ id: "d7", category: "bottom", color: "beige", formality: 2, name: "Beige wide-leg trousers", brand: "Zara", size: "40", wornDates: [daysAgo(12)] }),
        s({ id: "d8", category: "dress", color: "navy", formality: 3, name: "Navy maxi dress", brand: "Mango", size: "S", wornDates: [daysAgo(70)] }),
        s({ id: "d9", category: "outer", color: "black", warmth: 3, formality: 2, longLength: false, name: "Black wool coat", brand: "H&M", size: "M" }),
        s({ id: "d10", category: "outer", color: "denim", warmth: 2, longLength: false, name: "Denim jacket", brand: "Levi's", size: "M", addedAt: daysAgo(200) }),
        s({ id: "d11", category: "shoes", color: "white", longSleeves: false, longLength: false, name: "White sneakers", brand: "Nike", size: "39" }),
        s({ id: "d12", category: "shoes", color: "black", formality: 3, longSleeves: false, longLength: false, name: "Black ankle boots", brand: "Zara", size: "39", warmth: 3 }),
        s({ id: "d13", category: "hijab", color: "grey", warmth: 1, formality: 2, longSleeves: false, longLength: false, name: "Grey jersey hijab" }),
        s({ id: "d14", category: "hijab", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false, name: "Beige chiffon hijab" }),
    ];
    return lang === "ar" ? items.map((i) => ({ ...i, name: AR_NAMES[i.id] ?? i.name })) : items;
}
