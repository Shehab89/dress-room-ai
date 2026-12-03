import { colorInfo, type Item } from "@/lib/wardrobe";

// Simple flat illustrations so items without a photo (and shop items) still look tidy.
const PATHS: Record<Item["category"], (long: boolean) => string> = {
    top: (long) => long
        ? "M36 14 L50 20 L64 14 L84 24 L92 70 L80 72 L74 40 L72 88 L28 88 L26 40 L20 72 L8 70 L16 24 Z"
        : "M36 14 L50 20 L64 14 L86 26 L80 42 L72 38 L72 88 L28 88 L28 38 L20 42 L14 26 Z",
    bottom: (long) => long
        ? "M30 10 L70 10 L76 92 L58 92 L50 34 L42 92 L24 92 Z"
        : "M30 18 L70 18 L76 62 L56 62 L50 38 L44 62 L24 62 Z",
    dress: (long) => long
        ? "M40 8 L60 8 L64 30 L58 34 L80 94 L20 94 L42 34 L36 30 Z"
        : "M40 12 L60 12 L64 32 L58 36 L74 72 L26 72 L42 36 L36 32 Z",
    outer: () => "M34 10 L50 26 L66 10 L86 20 L94 80 L80 82 L74 44 L74 94 L52 94 L50 30 L48 94 L26 94 L26 44 L20 82 L6 80 L14 20 Z",
    shoes: () => "M12 52 L40 48 L52 60 L84 62 Q94 64 92 74 L90 78 L12 78 Z",
    hijab: () => "M50 8 C30 8 22 24 22 42 C22 58 16 74 10 88 L90 88 C84 74 78 58 78 42 C78 24 70 8 50 8 Z M50 22 C40 22 36 32 36 42 C36 52 42 58 50 58 C58 58 64 52 64 42 C64 32 60 22 50 22 Z",
};

export function GarmentArt({ item, className = "" }: { item: Pick<Item, "category" | "color" | "longSleeves" | "longLength">; className?: string }) {
    const { hex } = colorInfo(item.color);
    const long = item.category === "top" ? item.longSleeves : item.longLength;
    return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
            <path d={PATHS[item.category](long)} fill={hex} fillRule="evenodd" stroke="rgba(26,46,76,0.25)" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
    );
}

/** Photo if the user took one, illustration otherwise. */
export function ItemVisual({ item, className = "" }: { item: Item; className?: string }) {
    if (item.photo) {
        // eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing to optimise
        return <img src={item.photo} alt={item.name ?? ""} className={`object-cover ${className}`} />;
    }
    return (
        <div className={`flex items-center justify-center bg-[#F4F7F6] ${className}`}>
            <GarmentArt item={item} className="w-3/4 h-3/4" />
        </div>
    );
}
