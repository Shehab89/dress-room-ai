// Which brand to suggest for a shop idea: one the user already buys from when it
// makes that kind of piece, otherwise a well-known brand in their price range.

import { brandsFor, findBrand, garmentType, type Brand } from "./clothing-db";
import type { Category, Item, Profile } from "./wardrobe";

type Tier = Brand["tier"];

// Brands that only (or mainly) make some kinds of pieces. Others make everything.
const SHOES = ["Geox", "Camper", "Clarks", "Ecco", "Dr. Martens", "Birkenstock", "Hush Puppies", "Tod's", "Church's", "Crockett & Jones",
    "Floris van Bommel", "Gabor", "Tamaris", "Rieker", "Mephisto", "UGG", "Crocs", "Havaianas", "Veja", "Sebago", "Sperry",
    "Christian Louboutin", "Jimmy Choo", "Manolo Blahnik", "Bata", "Deichmann", "Van Lier", "Manfield", "Omoda", "Van Haren", "Sacha",
    "Mazzeltov", "Steve Madden", "Skechers", "Converse", "Timberland", "On", "Hoka", "Salomon", "Saucony", "Mizuno", "Onitsuka Tiger",
    "Asics", "New Balance", "Vans", "Foot Locker", "Snipes", "Shoeby"];
const SOCKS = ["Happy Socks", "Falke", "Burlington", "Stance", "Bombas", "Darn Tough", "Bonne Maison", "Wolford", "Pierre Mantoux", "Calzedonia", "Tezenis"];
const OUTERWEAR = ["Canada Goose", "Moncler", "Rains", "Barbour", "Arc'teryx", "Mammut", "Helly Hansen", "Jack Wolfskin", "Peak Performance",
    "The North Face", "Columbia", "Patagonia", "Fjällräven", "Napapijri"];
const ACCESSORIES = ["Ray-Ban", "Fossil", "Casio", "Swatch", "Seiko", "Daniel Wellington", "Michael Kors", "Coach", "Eastpak", "Herschel",
    "Pandora", "Longchamp", "Furla", "Accessorize", "Bijou Brigitte"];
const ARABIC_MEN = ["Lomar", "Namshi", "Ounass", "Max Fashion", "Centrepoint", "Splash"];
const MODEST_WOMEN = ["Bouguessa", "Hessa Falasi", "Rabia Z", "Haute Hijab", "Inayah", "Aaliya Collections", "Modanisa", "Namshi", "Ounass", "Max Fashion", "Centrepoint", "Splash", "Aab"];
// Pieces only these brands make well: thobes, abayas, shemaghs…
const ARABIC_TYPES_MEN = new Set(["thobe", "kandura", "winter-thobe", "jalabiya-men", "bisht", "sadriya", "shemagh", "ghutra", "taqiyah", "kuma", "arabic-sandals"]);
const ARABIC_TYPES_WOMEN = new Set(["abaya", "open-abaya", "jalabiya", "embroidered-thobe", "takchita", "isdal", "kaftan", "shayla", "khimar", "niqab", "turban", "head-scarf", "djellaba", "farwa"]);

/** Regional traditional dress (thobe, abaya, farwa…): suggested only to people who already wear it. */
export const isTraditional = (typeId?: string) => !!typeId && (ARABIC_TYPES_MEN.has(typeId) || ARABIC_TYPES_WOMEN.has(typeId));

const sets = { shoes: new Set(SHOES), socks: new Set(SOCKS), outer: new Set(OUTERWEAR), acc: new Set(ACCESSORIES) };

function makes(b: Brand, cat: Category, typeId?: string): boolean {
    if (typeId && ARABIC_TYPES_MEN.has(typeId)) return ARABIC_MEN.includes(b.name);
    if (typeId && ARABIC_TYPES_WOMEN.has(typeId)) return MODEST_WOMEN.includes(b.name);
    if (sets.shoes.has(b.name) && b.kind === "brand") return cat === "shoes";
    if (sets.socks.has(b.name)) return cat === "socks";
    if (sets.acc.has(b.name)) return cat === "accessory" && accessoryFit(b.name, typeId);
    if (sets.outer.has(b.name)) return cat === "outer" || (cat === "headwear" && b.name !== "Rains");
    if (b.name === "Lomar" || b.name === "Bouguessa" || b.name === "Hessa Falasi" || b.name === "Rabia Z" || b.name === "Haute Hijab") return false;
    if (cat === "accessory") return b.kind === "store" || !["watch", "cufflinks"].includes(typeId ?? "");
    if (cat === "socks") return ["Uniqlo", "H&M", "Primark", "Nike", "Adidas", "Puma", "Tommy Hilfiger", "Calvin Klein", "Marks & Spencer", "Hema"].includes(b.name);
    if (cat === "shoes") return b.kind === "store" || ["Nike", "Adidas", "Puma", "Reebok", "Zara", "H&M", "Mango", "Massimo Dutti", "COS", "Primark", "Pull&Bear", "Bershka", "Guess", "Calvin Klein", "Tommy Hilfiger", "Hugo Boss", "Lacoste", "Ralph Lauren", "Gucci", "Prada", "Fila", "Kappa", "Under Armour", "Champion"].includes(b.name) || sets.shoes.has(b.name);
    return true;
}

// What each accessory specialist actually makes.
const WATCHES = new Set(["watch"]), BAGS = new Set(["backpack", "messenger-bag", "briefcase", "handbag", "crossbody-bag", "tote-bag", "clutch"]);
const JEWELLERY = new Set(["necklace", "earrings", "bracelet", "hair-clip", "cufflinks"]);
function accessoryFit(name: string, typeId?: string): boolean {
    const t = typeId ?? "";
    switch (name) {
        case "Ray-Ban": return t === "sunglasses";
        case "Casio": case "Swatch": case "Seiko": return WATCHES.has(t);
        case "Daniel Wellington": return WATCHES.has(t) || t === "bracelet";
        case "Fossil": return WATCHES.has(t) || BAGS.has(t) || t === "leather-belt" || t === "leather-bracelet-men";
        case "Eastpak": case "Herschel": return t === "backpack" || t === "messenger-bag";
        case "Pandora": return JEWELLERY.has(t);
        case "Longchamp": case "Furla": case "Coach": return BAGS.has(t) || t === "leather-belt" || t === "waist-belt";
        case "Michael Kors": return WATCHES.has(t) || BAGS.has(t) || t === "sunglasses";
        default: return true; // Accessorize, Bijou Brigitte: jewellery, bags, belts, hair
    }
}

/** The price tier that fits a per-piece budget in euros. */
function tierFor(budget: number): Tier[] {
    if (budget <= 40) return ["budget"];
    if (budget <= 90) return ["budget", "mid"];
    if (budget <= 250) return ["mid", "premium"];
    if (budget <= 600) return ["premium", "luxury"];
    return ["luxury", "premium"];
}

// Well-known names first when nothing else decides, so suggestions are easy to find.
const POPULAR = ["Zara", "H&M", "Uniqlo", "Mango", "COS", "Massimo Dutti", "Nike", "Adidas", "Levi's", "Tommy Hilfiger", "Ecco", "Clarks",
    "Happy Socks", "Falke", "The North Face", "Rains", "Lomar", "Modanisa", "Namshi", "Arket", "Ralph Lauren", "Hugo Boss", "Geox", "Vans"];

export interface BrandPick {
    brand: Brand;
    /** The user already owns clothes from this brand. */
    owned: boolean;
}

/** Up to `n` brands to suggest for this piece, best first. */
export function pickBrands(item: Pick<Item, "category" | "type">, items: Item[], profile: Pick<Profile, "wear" | "budget">, n = 2): BrandPick[] {
    const tiers = tierFor(profile.budget);
    const ownedCount = new Map<string, number>();
    for (const i of items) {
        const b = findBrand(i.brand);
        if (b) ownedCount.set(b.id, (ownedCount.get(b.id) ?? 0) + 1);
    }
    const g = garmentType(item.type);
    const pool = brandsFor(profile.wear).filter((b) => b.kind === "brand" || ARABIC_TYPES_MEN.has(item.type ?? "") || ARABIC_TYPES_WOMEN.has(item.type ?? ""));
    const scored = pool
        .filter((b) => makes(b, item.category, g?.id))
        .map((b) => {
            const owned = ownedCount.get(b.id) ?? 0;
            const tierOk = tiers.includes(b.tier);
            const pop = POPULAR.indexOf(b.name);
            const score = owned * 4 + (tierOk ? 3 : b.tier === "luxury" ? -4 : 0) + (pop >= 0 ? 2 - pop * 0.05 : 0);
            return { brand: b, owned: owned > 0, score };
        })
        .sort((a, b) => b.score - a.score);
    return scored.slice(0, n).map(({ brand, owned }) => ({ brand, owned }));
}
