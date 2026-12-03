"use client";

import { useStore } from "@/lib/store";
import { samplePhoto } from "@/lib/sample-photos";
import { colorInfo, type Item } from "@/lib/wardrobe";

type Visual = Pick<Item, "category" | "color"> & Partial<Pick<Item, "id" | "photo" | "photoClean" | "name">>;

/** Fabric swatch in the item's colour, used until there's a real photo. */
function Swatch({ item, compact, className }: { item: Visual; compact: boolean; className: string }) {
    const { t } = useStore();
    const { hex } = colorInfo(item.color);
    return (
        <div
            className={`relative overflow-hidden border border-[#1A2E4C]/10 ${className}`}
            style={{
                backgroundColor: hex,
                // Soft light from the top and a fine weave, so it reads as fabric, not a flat block.
                backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.28), rgba(0,0,0,0.12)), repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.05) 2px 4px)",
            }}
            role="img"
            aria-label={item.name || `${t(`color.${item.color}`)} ${t(`cat.${item.category}`)}`}
        >
            {!compact && (
                <span className="absolute bottom-2 start-2 end-2 truncate rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#1A2E4C] text-center">
                    {t(`cat.${item.category}`)}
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
