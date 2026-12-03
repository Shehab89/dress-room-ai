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
    { ...base, id: "s1", type: "puffer-jacket", category: "outer", color: "yellow", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Zara", name: "Padded winter jacket", price: 40 },
    { ...base, id: "s2", type: "wool-coat", category: "outer", color: "camel", warmth: 3, formality: 3, longSleeves: true, longLength: false, brand: "Mango", name: "Wool-blend long coat", price: 90 },
    { ...base, id: "s3", type: "shirt", category: "top", color: "white", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "COS", name: "Relaxed poplin shirt", price: 45 },
    { ...base, id: "s4", type: "jumper", category: "top", color: "beige", warmth: 3, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Merino crew-neck jumper", price: 40 },
    { ...base, id: "s5", type: "wide-leg-trousers", category: "bottom", color: "black", warmth: 2, formality: 2, longSleeves: false, longLength: true, brand: "Zara", name: "Wide-leg trousers", price: 30, for: "women" },
    { ...base, id: "s6", type: "jeans", category: "bottom", color: "denim", warmth: 2, formality: 1, longSleeves: false, longLength: true, brand: "H&M", name: "Straight-leg jeans", price: 25 },
    { ...base, id: "s7", type: "evening-dress", category: "dress", color: "burgundy", warmth: 2, formality: 3, longSleeves: true, longLength: true, brand: "Mango", name: "Satin maxi dress", price: 55, for: "women" },
    { ...base, id: "s8", type: "shirt-dress", category: "dress", color: "olive", warmth: 2, formality: 1, longSleeves: true, longLength: true, brand: "H&M", name: "Shirt dress", price: 35, for: "women" },
    { ...base, id: "s9", type: "sneakers", category: "shoes", color: "white", warmth: 2, formality: 1, longSleeves: false, longLength: false, brand: "Adidas", name: "Leather sneakers", price: 60 },
    { ...base, id: "s10", type: "loafers", category: "shoes", color: "black", warmth: 2, formality: 3, longSleeves: false, longLength: false, brand: "Mango", name: "Leather loafers", price: 50 },
    { ...base, id: "s11", type: "wool-scarf", category: "headwear", color: "camel", warmth: 3, formality: 2, longSleeves: false, longLength: false, brand: "Arket", name: "Wool scarf", price: 35 },
    { ...base, id: "s12", type: "beanie", category: "headwear", color: "navy", warmth: 3, formality: 1, longSleeves: false, longLength: false, brand: "Uniqlo", name: "Rib-knit beanie", price: 15 },
    { ...base, id: "s13", type: "t-shirt", category: "top", color: "pink", warmth: 1, formality: 1, longSleeves: false, longLength: false, brand: "H&M", name: "Cotton T-shirt", price: 10 },
    { ...base, id: "s14", type: "trench-coat", category: "outer", color: "navy", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Light trench coat", price: 70 },
    { ...base, id: "s15", type: "blazer", category: "outer", color: "navy", warmth: 2, formality: 3, longSleeves: true, longLength: false, brand: "Zara", name: "Wool-blend blazer", price: 70, for: "men" },
    { ...base, id: "s16", type: "chinos", category: "bottom", color: "beige", warmth: 2, formality: 2, longSleeves: false, longLength: true, brand: "Uniqlo", name: "Slim-fit chinos", price: 40, for: "men" },
    { ...base, id: "s17", type: "shirt", category: "top", color: "blue", warmth: 2, formality: 2, longSleeves: true, longLength: false, brand: "Uniqlo", name: "Oxford shirt", price: 30 },
    { ...base, id: "s18", type: "head-scarf", category: "headwear", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false, brand: "H&M", name: "Jersey head scarf", price: 12, for: "women" },
];

/** Whether a shop item is relevant to who the user dresses for. */
export const forWearer = (item: ShopItem, wear: Wear) => wear === "all" || !item.for || item.for === wear;

export const findInStoresUrl = (item: ShopItem) =>
    `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(`${item.brand} ${item.name}`)}`;

export const sellUrl = (q: string) => `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(q)}`;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

type Seed = Partial<Item> & Pick<Item, "id" | "category" | "color" | "type">;

const WOMEN: Seed[] = [
    { id: "w1", type: "shirt", category: "top", color: "white", formality: 2, brand: "Zara", size: "M", wornDates: [daysAgo(3)] },
    { id: "w2", type: "jumper", category: "top", color: "grey", warmth: 3, brand: "Uniqlo", size: "M", wornDates: [daysAgo(9)] },
    { id: "w3", type: "blouse", category: "top", color: "navy", formality: 2, brand: "Mango", size: "S" },
    { id: "w4", type: "t-shirt", category: "top", color: "green", warmth: 1, longSleeves: false, brand: "H&M", size: "M", wornDates: [daysAgo(20)] },
    { id: "w5", type: "trousers", category: "bottom", color: "black", formality: 2, brand: "Zara", size: "40", wornDates: [daysAgo(1)] },
    { id: "w6", type: "jeans", category: "bottom", color: "denim", brand: "Levi's", size: "29" },
    { id: "w7", type: "wide-leg-trousers", category: "bottom", color: "beige", formality: 2, brand: "Zara", size: "40", wornDates: [daysAgo(12)] },
    { id: "w8", type: "maxi-dress", category: "dress", color: "navy", formality: 3, brand: "Mango", size: "S", wornDates: [daysAgo(70)] },
    { id: "w9", type: "wool-coat", category: "outer", color: "black", warmth: 3, formality: 2, longLength: false, brand: "H&M", size: "M" },
    { id: "w10", type: "denim-jacket", category: "outer", color: "denim", longLength: false, brand: "Levi's", size: "M", addedAt: daysAgo(200) },
    { id: "w11", type: "sneakers", category: "shoes", color: "white", longSleeves: false, longLength: false, brand: "Nike", size: "39" },
    { id: "w12", type: "ankle-boots", category: "shoes", color: "black", warmth: 3, formality: 3, longSleeves: false, longLength: false, brand: "Zara", size: "39" },
    { id: "w13", type: "wool-scarf", category: "headwear", color: "grey", warmth: 3, formality: 2, longSleeves: false, longLength: false },
    { id: "w14", type: "light-scarf", category: "headwear", color: "beige", warmth: 1, formality: 2, longSleeves: false, longLength: false },
];

const UNISEX: Seed[] = [
    { id: "m1", type: "shirt", category: "top", color: "white", formality: 2, brand: "Uniqlo", size: "L", wornDates: [daysAgo(3)] },
    { id: "m2", type: "jumper", category: "top", color: "grey", warmth: 3, brand: "Uniqlo", size: "L", wornDates: [daysAgo(9)] },
    { id: "m3", type: "polo", category: "top", color: "navy", formality: 2, brand: "Lacoste", size: "L" },
    { id: "m4", type: "t-shirt", category: "top", color: "green", warmth: 1, longSleeves: false, brand: "H&M", size: "L", wornDates: [daysAgo(20)] },
    { id: "m5", type: "trousers", category: "bottom", color: "black", formality: 2, brand: "Zara", size: "32", wornDates: [daysAgo(1)] },
    { id: "m6", type: "jeans", category: "bottom", color: "denim", brand: "Levi's", size: "32" },
    { id: "m7", type: "chinos", category: "bottom", color: "beige", formality: 2, brand: "Zara", size: "32", wornDates: [daysAgo(12)] },
    { id: "m8", type: "blazer", category: "outer", color: "navy", warmth: 2, formality: 3, longLength: false, brand: "Mango", size: "50", wornDates: [daysAgo(70)] },
    { id: "m9", type: "wool-coat", category: "outer", color: "black", warmth: 3, formality: 2, longLength: false, brand: "H&M", size: "L" },
    { id: "m10", type: "denim-jacket", category: "outer", color: "denim", longLength: false, brand: "Levi's", size: "L", addedAt: daysAgo(200) },
    { id: "m11", type: "sneakers", category: "shoes", color: "white", longSleeves: false, longLength: false, brand: "Nike", size: "43" },
    { id: "m12", type: "ankle-boots", category: "shoes", color: "brown", warmth: 3, formality: 3, longSleeves: false, longLength: false, brand: "Clarks", size: "43" },
    { id: "m13", type: "wool-scarf", category: "headwear", color: "grey", warmth: 3, formality: 2, longSleeves: false, longLength: false },
    { id: "m14", type: "beanie", category: "headwear", color: "black", warmth: 3, formality: 1, longSleeves: false, longLength: false },
];

/**
 * A small starter wardrobe so people can see the stylist work before adding their own clothes.
 * Items have no name: the label comes from type + colour, so it follows the app language.
 */
export function sampleWardrobe(wear: Wear = "all"): Item[] {
    return (wear === "women" ? WOMEN : UNISEX).map((p) => ({
        warmth: 2, formality: 1, longSleeves: true, longLength: true, wornDates: [], addedAt: daysAgo(120),
        ...p,
    }));
}
