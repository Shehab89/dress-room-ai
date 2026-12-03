"use client";

import { useState } from "react";
import { Check, CloudRain, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Outfit } from "@/lib/stylist";
import { ItemVisual } from "./garment-art";
import { Button } from "./ui-kit";
import { PreviewSheet } from "./preview-sheet";

/** Up to three outfit options with their reasons and actions. */
export function OutfitOptions({ outfits, rain, chooseLabel, onChoose, chosenIds }: {
    outfits: Outfit[];
    rain?: boolean;
    chooseLabel: string;
    onChoose: (o: Outfit) => void;
    chosenIds?: string[];
}) {
    const { t } = useStore();
    const [index, setIndex] = useState(0);
    const [previewing, setPreviewing] = useState(false);
    const o = outfits[Math.min(index, outfits.length - 1)];
    if (!o) return null;
    const isChosen = !!chosenIds && chosenIds.length === o.items.length && o.items.every((i) => chosenIds.includes(i.id));

    return (
        <div className="space-y-4">
            {outfits.length > 1 && (
                <div role="tablist" className="grid gap-2 bg-[#F4F7F6] p-1 rounded-full" style={{ gridTemplateColumns: `repeat(${outfits.length}, 1fr)` }}>
                    {outfits.map((_, i) => (
                        <button key={i} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)}
                            className={`min-h-10 rounded-full text-sm font-semibold transition-colors ${i === index ? "bg-white shadow-sm text-[#1A2E4C]" : "text-[#636E72]"}`}>
                            {t("options.n", { n: i + 1 })}
                        </button>
                    ))}
                </div>
            )}
            <ul className={`grid gap-3 ${o.items.length > 3 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
                {o.items.map((i) => (
                    <li key={i.id} className="space-y-1">
                        <ItemVisual item={i} className="w-full aspect-[4/5] rounded-2xl" />
                        <p className="text-xs sm:text-sm font-semibold leading-tight">{i.name || `${t(`color.${i.color}`)} ${t(`cat.${i.category}`)}`}</p>
                    </li>
                ))}
            </ul>
            <ul className="space-y-1.5 text-sm text-[#636E72]">
                {o.reasons.map((r) => <li key={r} className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{t(r)}</li>)}
                {rain && <li className="flex gap-2"><CloudRain className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />{t("why.rain")}</li>}
            </ul>
            <div className="flex gap-3">
                {isChosen ? (
                    <p className="flex-1 flex items-center justify-center gap-2 min-h-12 rounded-full bg-emerald-50 text-emerald-700 font-semibold"><Check className="w-5 h-5" />{t("options.planned")}</p>
                ) : (
                    <Button variant="accent" className="flex-1" onClick={() => onChoose(o)}><Check className="w-5 h-5" />{chooseLabel}</Button>
                )}
                <Button variant="outline" className="px-4 text-sm" onClick={() => setPreviewing(true)}><Sparkles className="w-4 h-4" />{t("today.seeOnMe")}</Button>
            </div>
            <PreviewSheet open={previewing} onClose={() => setPreviewing(false)} items={o.items} />
        </div>
    );
}
