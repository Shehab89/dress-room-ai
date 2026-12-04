"use client";

import { useMemo } from "react";
import { Share2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { wardrobeReport } from "@/lib/report";
import { ItemVisual } from "./item-visual";

/** A year-in-review card for the wardrobe, shareable as text. */
export function WardrobeReportCard() {
    const { t, label, items, money } = useStore();
    const r = useMemo(() => wardrobeReport(items), [items]);
    if (items.length < 3) return null;

    const lines = [
        t("report.items", { n: r.items }),
        r.wears ? t("report.wears", { n: r.wears }) : "",
        r.mostWorn ? t("report.mostWorn", { item: label(r.mostWorn.item), n: r.mostWorn.n }) : "",
        r.bestValue ? t("report.bestValue", { item: label(r.bestValue.item), price: money(r.bestValue.perWear) }) : "",
        r.topColor ? t("report.topColor", { color: t(`color.${r.topColor.color}`), share: r.topColor.share }) : "",
        r.neverWorn ? t("report.neverWorn", { n: r.neverWorn }) : "",
    ].filter(Boolean);

    const share = async () => {
        const text = `${t("report.title", { year: r.year })}\n${lines.map((l) => `• ${l}`).join("\n")}\n\nDress Room AI · ${window.location.origin}/`;
        try {
            if (navigator.share) await navigator.share({ text });
            else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
        } catch { /* the user closed the share sheet */ }
    };

    return (
        <section className="rounded-3xl p-5 text-white bg-gradient-to-br from-[#1A2E4C] to-[#3B4A6B] space-y-4">
            <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="w-5 h-5 text-[#FFB59A]" />{t("report.title", { year: r.year })}</h2>
                <button type="button" onClick={share} className="inline-flex items-center gap-1.5 text-sm font-semibold bg-white/15 hover:bg-white/25 rounded-full px-3 py-1.5">
                    <Share2 className="w-4 h-4" />{t("report.share")}
                </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-white/10 py-3"><p className="text-2xl font-bold">{r.items}</p><p className="text-xs text-white/70">{t("report.pieces")}</p></div>
                <div className="rounded-2xl bg-white/10 py-3"><p className="text-2xl font-bold">{r.wears}</p><p className="text-xs text-white/70">{t("report.wearsShort")}</p></div>
                <div className="rounded-2xl bg-white/10 py-3"><p className="text-2xl font-bold">{r.neverWorn}</p><p className="text-xs text-white/70">{t("report.unworn")}</p></div>
            </div>
            {(r.mostWorn || r.bestValue) && (
                <div className="grid sm:grid-cols-2 gap-2">
                    {r.mostWorn && (
                        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-2">
                            <ItemVisual item={r.mostWorn.item} compact className="w-12 h-14 rounded-xl shrink-0" />
                            <p className="text-sm">{t("report.mostWorn", { item: label(r.mostWorn.item), n: r.mostWorn.n })}</p>
                        </div>
                    )}
                    {r.bestValue && (
                        <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-2">
                            <ItemVisual item={r.bestValue.item} compact className="w-12 h-14 rounded-xl shrink-0" />
                            <p className="text-sm">{t("report.bestValue", { item: label(r.bestValue.item), price: money(r.bestValue.perWear) })}</p>
                        </div>
                    )}
                </div>
            )}
            {!r.bestValue && <p className="text-xs text-white/70">{t("report.addPrices")}</p>}
        </section>
    );
}
