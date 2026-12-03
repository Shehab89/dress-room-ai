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

/** Short English description of the person for the AI try-on (never shown to the user). */
export function personSummary(profile: Pick<Profile, "wear" | "birthYear" | "heightCm" | "shoulderCm" | "chestCm" | "waistCm">, items: Item[]): string {
    const parts: string[] = [];
    if (profile.wear === "women") parts.push("woman");
    else if (profile.wear === "men") parts.push("man");
    const age = ageFrom(profile.birthYear);
    if (age) parts.push(`about ${age} years old`);
    if (profile.heightCm) parts.push(`${profile.heightCm} cm tall`);
    if (profile.shoulderCm) parts.push(`shoulders ${profile.shoulderCm} cm wide`);
    if (profile.chestCm) parts.push(`chest ${profile.chestCm} cm`);
    if (profile.waistCm) parts.push(`waist ${profile.waistCm} cm`);
    const sizes = usualSizes(items).map((s) => `${s.group} ${s.size}`);
    if (sizes.length) parts.push(`usually wears size ${sizes.join(", ")}`);
    return parts.join(", ");
}
