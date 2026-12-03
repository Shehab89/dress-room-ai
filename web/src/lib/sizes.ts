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

/** Plain words for body shape, from what the user entered (never shown to the user). */
export function bodyShape(profile: Pick<Profile, "wear" | "heightCm" | "shoulderCm" | "weightKg" | "build">): string[] {
    const out: string[] = [];
    const woman = profile.wear === "women";
    const h = profile.heightCm;
    if (h) {
        if (h >= (woman ? 175 : 186)) out.push("tall");
        else if (h <= (woman ? 157 : 167)) out.push("short");
    }
    if (profile.build) out.push(BUILD_WORDS[profile.build]);
    else if (h && profile.weightKg) {
        const bmi = profile.weightKg / (h / 100) ** 2;
        if (bmi < 19) out.push(BUILD_WORDS.slim);
        else if (bmi >= 30) out.push(BUILD_WORDS.heavy);
        else if (bmi >= 26) out.push("stocky, solid build with some extra weight");
        else out.push(BUILD_WORDS.average);
    }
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
