// Reference database of clothing: garment types, materials, patterns, size
// systems and brands. The data lives as JSON in src/data/ so it can seed a
// server database later without changes; this module gives typed access.

import garmentTypes from "@/data/garment-types.json";
import materials from "@/data/materials.json";
import patterns from "@/data/patterns.json";
import sizes from "@/data/sizes.json";
import brands from "@/data/brands.json";
import type { Category, ColorId, Item, Level, Wear } from "./wardrobe";

type Lang = "en" | "ar";
type For = "women" | "men" | "all";

export type SizeSystemId = "letter" | "eu_women" | "eu_men" | "jeans" | "shoes" | "one";

export interface GarmentType {
    id: string;
    cat: Category;
    en: string;
    ar: string;
    for: For;
    warmth: Level;
    formality: Level;
    longSleeves: boolean;
    longLength: boolean;
    /** "eu" picks the women's or men's EU scale from who the item is for. */
    sizes: "letter" | "eu" | "jeans" | "shoes" | "one";
    material: string;
    /** The Arabic noun is feminine, so the colour takes its feminine form (كنزة رمادية). */
    arFem?: boolean;
    /** Colours this piece usually comes in (accessories: gold or silver jewellery…). */
    colors?: ColorId[];
}

export interface Material { id: string; en: string; ar: string; /** -1 cooler, +1 warmer than the type's default. */ warmthShift: number }
export interface Pattern { id: string; en: string; ar: string; /** Counts as a statement piece when pairing. */ busy: boolean }
export interface SizeSystem { en: string; ar: string; values: string[] }
export interface Brand {
    id: string;
    name: string;
    /** "store" sells many brands (Zalando, de Bijenkorf…). */
    kind: "brand" | "store";
    tier: "budget" | "mid" | "premium" | "luxury";
    for: For;
    country: string;
    site: string;
}

export const GARMENT_TYPES = garmentTypes as GarmentType[];
export const MATERIALS = materials as Material[];
export const PATTERNS = patterns as Pattern[];
export const SIZE_SYSTEMS = sizes.systems as Record<SizeSystemId, SizeSystem>;
export const SIZE_CONVERSIONS = sizes.conversions;
export const BRANDS = brands as Brand[];

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const TYPE_MAP = byId(GARMENT_TYPES);
const MATERIAL_MAP = byId(MATERIALS);
const PATTERN_MAP = byId(PATTERNS);

export const garmentType = (id?: string) => (id ? TYPE_MAP.get(id) : undefined);
export const material = (id?: string) => (id ? MATERIAL_MAP.get(id) : undefined);
export const pattern = (id?: string) => (id ? PATTERN_MAP.get(id) : undefined);

const fits = (f: For, wear: Wear) => f === "all" || wear === "all" || f === wear;

/** Garment types in a category, for who the user dresses. */
export const typesFor = (cat: Category, wear: Wear) => GARMENT_TYPES.filter((g) => g.cat === cat && fits(g.for, wear));

/** Brands that make clothes for who the user dresses, brands first, then multi-brand stores. */
export const brandsFor = (wear: Wear) =>
    BRANDS.filter((b) => fits(b.for, wear)).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "brand" ? -1 : 1));

export const findBrand = (name?: string) => {
    if (!name) return undefined;
    const n = name.trim().toLowerCase();
    return BRANDS.find((b) => b.name.toLowerCase() === n);
};

/** Size systems that make sense for an item, most likely first. */
export function sizeSystemsFor(cat: Category, typeId: string | undefined, wear: Wear): SizeSystemId[] {
    const g = garmentType(typeId);
    const eu: SizeSystemId = g?.for === "women" || wear === "women" ? "eu_women" : g?.for === "men" || wear === "men" ? "eu_men" : "eu_women";
    const main: SizeSystemId =
        g?.sizes === "eu" ? eu : g?.sizes ?? (cat === "shoes" ? "shoes" : cat === "headwear" || cat === "accessory" ? "one" : "letter");
    const extra: SizeSystemId[] = main === "shoes" || main === "one" ? [] : main === "letter" ? [eu] : ["letter"];
    if (main === "jeans") extra.push(eu);
    return [main, ...extra];
}

/** Defaults for a garment type, so most items need one tap. */
export const typeDefaults = (g: GarmentType): Pick<Item, "category" | "type" | "warmth" | "formality" | "longSleeves" | "longLength" | "material"> => ({
    category: g.cat, type: g.id, warmth: g.warmth, formality: g.formality, longSleeves: g.longSleeves, longLength: g.longLength, material: g.material,
});

/** Warmth after choosing a material, starting from the type's default. */
export function warmthWithMaterial(typeId: string | undefined, materialId: string, fallback: Level): Level {
    const base = garmentType(typeId)?.warmth ?? fallback;
    const shift = material(materialId)?.warmthShift ?? 0;
    return Math.min(3, Math.max(1, base + shift)) as Level;
}

export const typeName = (id: string | undefined, lang: Lang) => {
    const g = garmentType(id);
    return g ? g[lang] : undefined;
};

// Feminine forms of Arabic colour adjectives, for feminine garment names.
const AR_FEMININE: Partial<Record<string, string>> = {
    black: "سوداء", white: "بيضاء", grey: "رمادية", navy: "كحلية", beige: "بيج", camel: "جملية", brown: "بنية",
    denim: "جينز", olive: "زيتية", green: "خضراء", blue: "زرقاء", burgundy: "عنابية", red: "حمراء", pink: "وردية",
    yellow: "صفراء", purple: "بنفسجية", cream: "كريمية", khaki: "كاكية", lightblue: "زرقاء فاتحة", teal: "تركوازية غامقة",
    mint: "نعناعية", orange: "برتقالية", mustard: "خردلية", coral: "مرجانية", lilac: "ليلكية", silver: "فضية", gold: "ذهبية",
    multi: "متعددة الألوان",
};

/** Arabic colour word that agrees with the garment's gender, if it differs from the default. */
export const arabicColorFor = (typeId: string | undefined, color: string) =>
    garmentType(typeId)?.arFem ? AR_FEMININE[color] : undefined;
