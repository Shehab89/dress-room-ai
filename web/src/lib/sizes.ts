import type { Category, Item, Profile } from "./wardrobe";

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

const BUILD_WORDS: Record<NonNullable<Profile["build"]>, string> = {
    slim: "slim, narrow frame",
    average: "average build",
    athletic: "athletic, muscular build",
    curvy: "curvy figure",
    heavy: "heavy-set, larger body with a fuller belly and wider waist",
};

/**
 * The body type the user's own measurements point to, if they entered enough.
 * BMI from height and weight; chest minus waist tells a V-shape or curves from a straight one.
 */
export function inferBuild(profile: Pick<Profile, "wear" | "heightCm" | "weightKg" | "chestCm" | "waistCm">): { build: NonNullable<Profile["build"]>; bmi?: number } | undefined {
    const { heightCm: h, weightKg: kg, chestCm: chest, waistCm: waist } = profile;
    const woman = profile.wear === "women";
    const bmi = h && kg ? kg / (h / 100) ** 2 : undefined;
    const drop = chest && waist ? chest - waist : undefined;
    const ratio = chest && waist ? waist / chest : undefined;
    if (bmi === undefined && drop === undefined) return undefined;
    const r = (build: NonNullable<Profile["build"]>) => ({ build, bmi: bmi && Math.round(bmi * 10) / 10 });
    if ((bmi ?? 0) >= 30 || (ratio ?? 0) >= 0.97) return r("heavy");
    if (bmi !== undefined && bmi < 18.5) return r("slim");
    if (woman && drop !== undefined && drop >= 20 && (bmi ?? 23) >= 22) return r("curvy");
    if (!woman && drop !== undefined && drop >= 16 && (bmi ?? 24) >= 22) return r("athletic");
    if ((bmi ?? 0) >= 27) return r(woman ? "curvy" : "heavy");
    if (bmi !== undefined && bmi < 20.5) return r("slim");
    return r("average");
}

/** Plain words for body shape, from what the user entered (never shown to the user). */
export function bodyShape(profile: Pick<Profile, "wear" | "heightCm" | "shoulderCm" | "weightKg" | "build" | "chestCm" | "waistCm">): string[] {
    const out: string[] = [];
    const woman = profile.wear === "women";
    const h = profile.heightCm;
    if (h) {
        if (h >= (woman ? 175 : 186)) out.push("tall");
        else if (h <= (woman ? 157 : 167)) out.push("short");
    }
    const build = profile.build ?? inferBuild(profile)?.build;
    if (build) out.push(BUILD_WORDS[build]);
    const s = profile.shoulderCm;
    if (s) {
        if (s >= (woman ? 42 : 49)) out.push("broad shoulders");
        else if (s <= (woman ? 36 : 42)) out.push("narrow shoulders");
    }
    return out;
}

/** Short English description of the person for the AI try-on (never shown to the user). */
export function personSummary(
    profile: Pick<Profile, "wear" | "birthYear" | "heightCm" | "shoulderCm" | "chestCm" | "waistCm" | "weightKg" | "build">,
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
    const sizes = usualSizes(items).map((s) => `${s.group} ${s.size}`);
    if (sizes.length) parts.push(`usually wears size ${sizes.join(", ")}`);
    return parts.join(", ");
}
