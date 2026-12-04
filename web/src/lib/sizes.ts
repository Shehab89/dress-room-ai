import type { Category, Item, Profile, Shape } from "./wardrobe";

/** Size groups people think in, worked out from the clothes they own. */
export type SizeGroup = "tops" | "bottoms" | "dresses" | "outer" | "shoes";

const GROUP: Partial<Record<Category, SizeGroup>> = {
    top: "tops",
    bottom: "bottoms",
    dress: "dresses",
    outer: "outer",
    shoes: "shoes",
};

export interface UsualSize {
    group: SizeGroup;
    size: string;
    /** How many of the user's items have this size. */
    n: number;
}

/** The most common size in each group, from the sizes entered on the user's own clothes. */
export function usualSizes(items: Item[]): UsualSize[] {
    const counts = new Map<SizeGroup, Map<string, number>>();
    for (const i of items) {
        const g = GROUP[i.category];
        const size = i.size?.trim();
        if (!g || !size) continue;
        const m = counts.get(g) ?? new Map<string, number>();
        m.set(size, (m.get(size) ?? 0) + 1);
        counts.set(g, m);
    }
    const order: SizeGroup[] = ["tops", "bottoms", "dresses", "outer", "shoes"];
    return order.flatMap((group) => {
        const m = counts.get(group);
        if (!m) return [];
        const [size, n] = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        return [{ group, size, n }];
    });
}

export function ageFrom(birthYear?: number, now = new Date()): number | undefined {
    if (!birthYear) return undefined;
    const age = now.getFullYear() - birthYear;
    return age > 0 && age < 120 ? age : undefined;
}

type ShapeProfile = Pick<Profile, "wear" | "heightCm" | "weightKg" | "chestCm" | "waistCm" | "hipCm" | "shoulderCm" | "shape">;

export const bmiOf = (p: Pick<Profile, "heightCm" | "weightKg">) =>
    p.heightCm && p.weightKg ? Math.round((p.weightKg / (p.heightCm / 100) ** 2) * 10) / 10 : undefined;

/** How full the figure is, from BMI: scales the drawing and the words for the AI. */
export function fullness(p: Pick<Profile, "heightCm" | "weightKg">): number {
    const bmi = bmiOf(p);
    if (!bmi) return 1;
    return bmi < 18.5 ? 0.86 : bmi < 25 ? 1 : bmi < 30 ? 1.14 : 1.28;
}

/**
 * Body shape from chest/bust, waist and hips (cm), following the FFIT rules for women
 * and the chest–waist–hip rules used in men's apparel studies.
 */
export function inferShape(p: ShapeProfile): Shape | undefined {
    const { chestCm: b, waistCm: w, hipCm: h } = p;
    if (!b || !w) return undefined;
    if (p.wear === "women") {
        if (!h) return w >= b * 0.9 ? "apple" : undefined;
        if (w >= Math.max(b, h) * 0.9) return "apple";
        if (Math.abs(b - h) <= 5 && (b - w >= 23 || h - w >= 25)) return "hourglass";
        if (h - b > 5) return "pear";
        if (b - h > 5) return "inverted";
        return "rectangle";
    }
    if (w >= b * 0.95) return "apple";
    if (h && h - b > 3) return "pear";
    const drop = b - w;
    if (drop >= 15) return "inverted";
    if (drop >= 8) return "trapezoid";
    return "rectangle";
}

const SHAPE_WORDS: Record<Shape, string> = {
    hourglass: "hourglass figure: bust and hips about the same width with a clearly narrower waist",
    pear: "pear-shaped (triangle) body: hips and thighs wider than the shoulders and chest",
    inverted: "inverted-triangle body: broad shoulders and chest, narrower waist and hips",
    rectangle: "rectangle body: shoulders, waist and hips about the same width, little waist definition",
    apple: "apple-shaped (oval) body: fuller middle, the waist as wide as or wider than the chest, with a rounded belly",
    trapezoid: "trapezoid body: shoulders and chest a little wider than the waist and hips",
};

/** Plain words for body shape, from what the user entered (never shown to the user). */
export function bodyShape(p: ShapeProfile): string[] {
    const out: string[] = [];
    const woman = p.wear === "women";
    const h = p.heightCm;
    if (h) {
        if (h >= (woman ? 175 : 186)) out.push("tall");
        else if (h <= (woman ? 157 : 167)) out.push("short");
    }
    const bmi = bmiOf(p);
    if (bmi) out.push(bmi < 18.5 ? "very slim" : bmi < 25 ? "normal weight" : bmi < 30 ? "overweight, solid and fuller build" : "heavy-set, large body with a full belly");
    const shape = p.shape ?? inferShape(p);
    if (shape) out.push(SHAPE_WORDS[shape]);
    const s = p.shoulderCm;
    if (s) {
        if (s >= (woman ? 42 : 49)) out.push("broad shoulders");
        else if (s <= (woman ? 36 : 42)) out.push("narrow shoulders");
    }
    return out;
}

/** Short English description of the person for the AI try-on (never shown to the user). */
export function personSummary(
    profile: Pick<Profile, "wear" | "birthYear" | "heightCm" | "shoulderCm" | "chestCm" | "waistCm" | "hipCm" | "weightKg" | "shape">,
    items: Item[],
): string {
    const parts: string[] = [];
    if (profile.wear === "women") parts.push("woman");
    else if (profile.wear === "men") parts.push("man");
    const age = ageFrom(profile.birthYear);
    if (age) parts.push(`about ${age} years old`);
    parts.push(...bodyShape(profile));
    if (profile.heightCm) parts.push(`${profile.heightCm} cm tall`);
    if (profile.weightKg) parts.push(`${profile.weightKg} kg`);
    if (profile.shoulderCm) parts.push(`shoulders ${profile.shoulderCm} cm wide`);
    if (profile.chestCm) parts.push(`chest ${profile.chestCm} cm`);
    if (profile.waistCm) parts.push(`waist ${profile.waistCm} cm`);
    if (profile.hipCm) parts.push(`hips ${profile.hipCm} cm`);
    const sizes = usualSizes(items).map((s) => `${s.group} ${s.size}`);
    if (sizes.length) parts.push(`usually wears size ${sizes.join(", ")}`);
    return parts.join(", ");
}
