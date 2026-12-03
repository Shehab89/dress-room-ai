// Demo shop catalogue and sample wardrobe.
// Prices are examples until live store feeds (e.g. affiliate product feeds) are connected.

import type { Item, Wear } from "./wardrobe";

export interface ShopItem extends Item {
    brand: string;
    name: string;
    price: number; // EUR
    /** Leave out for unisex pieces. */
    for?: "women" | "men";
}

const base = { wornDates: [] as string[], addedAt: "2026-01-01" };

export const CATALOG: ShopItem[] = [
    { ...base, id: "s1", category: "outer", color: "yellow", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Zara", name: "Padded winter jacket", price: 40 },
    { ...base, id: "s2", category: "outer", color: "camel", warmth: 3, formality: 3, longSleeves: true, longLength: false, brand: "Mango", name: "Wool-blend long coat", price: 90 },
    { ...base, id: "s3", category: "top", color: "white", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "COS", name: "Relaxed poplin shirt", price: 45 },
    { ...base, id: "s4", category: "top", color: "beige", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Merino crew-neck jumper", price: 40 },
    { ...base, id: "s5", category: "bottom", color: "black", warmth: 2, formality: 2, longSleeves: false, longLength: true, brand: "Zara", name: "Wide-leg trousers", price: 30, for: "women" },
    { ...base, id: "s6", category: "bottom", color: "denim", warmth: 2, formality: 1, longSleeves: false, longLength: true, brand: "H&M", name: "Straight-leg jeans", price: 25 },
    { ...base, id: "s7", category: "dress", color: "burgundy", warmth: 2, formality: 3, longSleeves: true, longLength: true, brand: "Mango", name: "Satin maxi dress", price: 55, for: "women" },
    { ...base, id: "s8", category: "dress", color: "olive", warmth: 2, formality: 1, longSleeves: true, longLength: true, brand: "H&M", name: "Shirt dress", price: 35, for: "women" },
    { ...base, id: "s9", category: "shoes", color: "white", warmth: 2, formality: 1, longSleeves: false, longLength: false, brand: "Adidas", name: "Leather sneakers", price: 60 },
    { ...base, id: "s10", category: "shoes", color: "black", warmth: 2, formality: 3, longSleeves: false, longLength: false, brand: "Mango", name: "Leather loafers", price: 50 },
    { ...base, id: "s11", category: "headwear", color: "camel", warmth: 3, formality: 2, longSleeves: false, longLength: false, brand: "Arket", name: "Wool scarf", price: 35 },
    { ...base, id: "s12", category: "headwear", color: "navy", warmth: 3, formality: 1, longSleeves: false, longLength: false, brand: "Uniqlo", name: "Rib-knit beanie", price: 15 },
    { ...base, id: "s13", category: "top", color: "pink", warmth: 1, formality: 1, longSleeves: false, longLength: false, brand: "H&M", name: "Cotton T-shirt", price: 10 },
    { ...base, id: "s14", category: "outer", color: "navy", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Light trench coat", price: 70 },
    { ...base, id: "s15", category: "outer", color: "navy", warmth: 2, formality: 3, longSleeves: true, longLength: false, brand: "Zara", name: "Wool-blend blazer", price: 70, for: "men" },
    { ...base, id: "s16", category: "bottom", color: "beige", warmth: 2, formality: 2, longSleeves: false, longLength: true, brand: "Uniqlo", name: "Slim-fit chinos", price: 40, for: "men" },
    { ...base, id: "s17", category: "top", color: "blue", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Oxford shirt", price: 30 },
    { ...base, id: "s18", category: "headwear", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false, brand: "H&M", name: "Jersey head scarf", price: 12, for: "women" },
];

/** Whether a shop item is relevant to who the user dresses for. */
export const forWearer = (item: ShopItem, wear: Wear) => wear === "all" || !item.for || item.for === wear;

export const findInStoresUrl = (item: ShopItem) =>
    `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${item.brand} ${item.name}`)}`;

export const sellUrl = (q: string) => `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(q)}`;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

type Seed = Partial<Item> & Pick<Item, "id" | "category" | "color"> & { ar: string };

const WOMEN: Seed[] = [
    { id: "w1", category: "top", color: "white", formality: 2, name: "White shirt", ar: "قميص أبيض", brand: "Zara", size: "M", wornDates: [daysAgo(3)] },
    { id: "w2", category: "top", color: "grey", warmth: 3, name: "Grey jumper", ar: "كنزة رمادية", brand: "Uniqlo", size: "M", wornDates: [daysAgo(9)] },
    { id: "w3", category: "top", color: "navy", formality: 2, name: "Navy blouse", ar: "بلوزة كحلية", brand: "Mango", size: "S" },
    { id: "w4", category: "top", color: "green", warmth: 1, longSleeves: false, name: "Green T-shirt", ar: "تيشيرت أخضر", brand: "H&M", size: "M", wornDates: [daysAgo(20)] },
    { id: "w5", category: "bottom", color: "black", formality: 2, name: "Black trousers", ar: "بنطلون أسود", brand: "Zara", size: "40", wornDates: [daysAgo(1)] },
    { id: "w6", category: "bottom", color: "denim", name: "Blue jeans", ar: "جينز أزرق", brand: "Levi's", size: "29" },
    { id: "w7", category: "bottom", color: "beige", formality: 2, name: "Beige wide-leg trousers", ar: "بنطلون بيج واسع", brand: "Zara", size: "40", wornDates: [daysAgo(12)] },
    { id: "w8", category: "dress", color: "navy", formality: 3, name: "Navy maxi dress", ar: "فستان كحلي طويل", brand: "Mango", size: "S", wornDates: [daysAgo(70)] },
    { id: "w9", category: "outer", color: "black", warmth: 3, formality: 2, longLength: false, name: "Black wool coat", ar: "معطف صوف أسود", brand: "H&M", size: "M" },
    { id: "w10", category: "outer", color: "denim", longLength: false, name: "Denim jacket", ar: "جاكيت جينز", brand: "Levi's", size: "M", addedAt: daysAgo(200) },
    { id: "w11", category: "shoes", color: "white", longSleeves: false, longLength: false, name: "White sneakers", ar: "حذاء رياضي أبيض", brand: "Nike", size: "39" },
    { id: "w12", category: "shoes", color: "black", warmth: 3, formality: 3, longSleeves: false, longLength: false, name: "Black ankle boots", ar: "بوت أسود قصير", brand: "Zara", size: "39" },
    { id: "w13", category: "headwear", color: "grey", warmth: 3, formality: 2, longSleeves: false, longLength: false, name: "Grey wool scarf", ar: "وشاح صوف رمادي" },
    { id: "w14", category: "headwear", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false, name: "Beige silk scarf", ar: "وشاح حرير بيج" },
];

const UNISEX: Seed[] = [
    { id: "m1", category: "top", color: "white", formality: 2, name: "White oxford shirt", ar: "قميص أكسفورد أبيض", brand: "Uniqlo", size: "L", wornDates: [daysAgo(3)] },
    { id: "m2", category: "top", color: "grey", warmth: 3, name: "Grey jumper", ar: "كنزة رمادية", brand: "Uniqlo", size: "L", wornDates: [daysAgo(9)] },
    { id: "m3", category: "top", color: "navy", formality: 2, name: "Navy polo", ar: "بولو كحلي", brand: "Lacoste", size: "L" },
    { id: "m4", category: "top", color: "green", warmth: 1, longSleeves: false, name: "Green T-shirt", ar: "تيشيرت أخضر", brand: "H&M", size: "L", wornDates: [daysAgo(20)] },
    { id: "m5", category: "bottom", color: "black", formality: 2, name: "Black trousers", ar: "بنطلون أسود", brand: "Zara", size: "32", wornDates: [daysAgo(1)] },
    { id: "m6", category: "bottom", color: "denim", name: "Blue jeans", ar: "جينز أزرق", brand: "Levi's", size: "32" },
    { id: "m7", category: "bottom", color: "beige", formality: 2, name: "Beige chinos", ar: "بنطلون تشينو بيج", brand: "Zara", size: "32", wornDates: [daysAgo(12)] },
    { id: "m8", category: "outer", color: "navy", warmth: 2, formality: 3, longLength: false, name: "Navy blazer", ar: "بليزر كحلي", brand: "Mango", size: "50", wornDates: [daysAgo(70)] },
    { id: "m9", category: "outer", color: "black", warmth: 3, formality: 2, longLength: false, name: "Black wool coat", ar: "معطف صوف أسود", brand: "H&M", size: "L" },
    { id: "m10", category: "outer", color: "denim", longLength: false, name: "Denim jacket", ar: "جاكيت جينز", brand: "Levi's", size: "L", addedAt: daysAgo(200) },
    { id: "m11", category: "shoes", color: "white", longSleeves: false, longLength: false, name: "White sneakers", ar: "حذاء رياضي أبيض", brand: "Nike", size: "43" },
    { id: "m12", category: "shoes", color: "brown", warmth: 3, formality: 3, longSleeves: false, longLength: false, name: "Brown leather boots", ar: "بوت جلد بني", brand: "Clarks", size: "43" },
    { id: "m13", category: "headwear", color: "grey", warmth: 3, formality: 2, longSleeves: false, longLength: false, name: "Grey wool scarf", ar: "وشاح صوف رمادي" },
    { id: "m14", category: "headwear", color: "black", warmth: 3, formality: 1, longSleeves: false, longLength: false, name: "Black beanie", ar: "قبعة صوف سوداء" },
];

/** A small starter wardrobe so people can see the stylist work before adding their own clothes. */
export function sampleWardrobe(lang: "en" | "ar" = "en", wear: Wear = "all"): Item[] {
    return (wear === "women" ? WOMEN : UNISEX).map(({ ar, ...p }) => ({
        warmth: 2, formality: 1, longSleeves: true, longLength: true, wornDates: [], addedAt: daysAgo(120),
        ...p,
        name: lang === "ar" ? ar : p.name,
    }));
}
