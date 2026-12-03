"use client";

import { useStore } from "@/lib/store";
import { samplePhoto } from "@/lib/sample-photos";
import { colorInfo, type Item } from "@/lib/wardrobe";
import { typeName } from "@/lib/clothing-db";

// A light hint of the pattern on the swatch.
const PATTERN_LAYER: Record<string, [image: string, size: string][]> = {
    stripes: [["repeating-linear-gradient(90deg, rgba(255,255,255,0.35) 0 6px, transparent 6px 18px)", "auto"]],
    checks: [
        ["repeating-linear-gradient(0deg, rgba(255,255,255,0.25) 0 4px, transparent 4px 16px)", "auto"],
        ["repeating-linear-gradient(90deg, rgba(0,0,0,0.15) 0 4px, transparent 4px 16px)", "auto"],
    ],
    dots: [["radial-gradient(circle, rgba(255,255,255,0.55) 2.5px, transparent 3px)", "14px 14px"]],
    floral: [["radial-gradient(circle at 30% 30%, rgba(255,255,255,0.45) 5px, transparent 6px)", "26px 26px"]],
    animal: [["radial-gradient(ellipse 6px 4px, rgba(0,0,0,0.35) 60%, transparent 70%)", "18px 16px"]],
    graphic: [["radial-gradient(circle at 50% 40%, rgba(255,255,255,0.4) 18%, transparent 19%)", "auto"]],
};

function swatchLayers(item: Visual): { backgroundImage: string; backgroundSize: string } {
    const layers: [string, string][] = [
        // Soft light from the top, so it reads as fabric, not a flat block.
        ["linear-gradient(160deg, rgba(255,255,255,0.28), rgba(0,0,0,0.12))", "auto"],
        ...(PATTERN_LAYER[item.pattern ?? ""] ?? []),
        ...(item.color === "multi" ? [["linear-gradient(135deg, #e57c2f, #e8c23a 30%, #2f7d55 55%, #3a7bd5 75%, #7d5ba6)", "auto"] as [string, string]] : []),
        // Fine weave.
        ["repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.05) 2px 4px)", "auto"],
    ];
    return { backgroundImage: layers.map((l) => l[0]).join(", "), backgroundSize: layers.map((l) => l[1]).join(", ") };
}

type Visual = Pick<Item, "category" | "color"> & Partial<Pick<Item, "id" | "photo" | "photoClean" | "name" | "type" | "pattern">>;

/** Fabric swatch in the item's colour, used until there's a real photo. */
function Swatch({ item, compact, className }: { item: Visual; compact: boolean; className: string }) {
    const { t, label, lang } = useStore();
    const { hex } = colorInfo(item.color);
    const kind = typeName(item.type, lang) ?? t(`cat.${item.category}`);
    return (
        <div
            className={`relative overflow-hidden border border-[#1A2E4C]/10 ${className}`}
            style={{
                backgroundColor: hex,
                ...swatchLayers(item),
            }}
            role="img"
            aria-label={label(item)}
        >
            {!compact && (
                <span className="absolute bottom-2 start-2 end-2 truncate rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#1A2E4C] text-center">
                    {kind}
                </span>
            )}
        </div>
    );
}

/** The item's photo: the user's own, the demo stock photo, or a colour swatch. */
export function ItemVisual({ item, className = "", compact = false }: { item: Visual; className?: string; compact?: boolean }) {
    const stock = !item.photo && item.id ? samplePhoto(item.id) : undefined;
    const src = item.photo ?? stock;
    if (src) {
        // Product shots on white are shown whole; the user's own photos fill the frame.
        const fit = stock || item.photoClean ? "object-contain p-1" : "object-cover";
        // eslint-disable-next-line @next/next/no-img-element -- local data URL or small static photo
        return <img src={src} alt={item.name ?? ""} className={`${fit} bg-white ${className}`} />;
    }
    return <Swatch item={item} compact={compact} className={className} />;
}
