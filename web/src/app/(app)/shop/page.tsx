"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ExternalLink, Ruler, Sparkles, Tag } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATALOG, findInStoresUrl, forWearer, sellUrl } from "@/lib/catalog";
import { compatible, modestOk, outfitsUnlocked, similarOwned, sizeHint, unworn } from "@/lib/stylist";
import { CATEGORIES, type Category } from "@/lib/wardrobe";
import { GarmentArt, ItemVisual } from "@/components/garment-art";
import { Card, Chip, buttonClass } from "@/components/ui-kit";

export default function ShopPage() {
    const { t, items, profile } = useStore();
    const [filter, setFilter] = useState<Category | "all">("all");
    const [showOver, setShowOver] = useState(false);

    const ranked = useMemo(() => CATALOG
        .filter((c) => modestOk(c, profile.modest) && forWearer(c, profile.wear) && (c.category !== "headwear" || profile.headwear !== "never"))
        .map((c) => {
            const n = outfitsUnlocked(c, items, profile.modest);
            return {
                c, n,
                cpo: n ? c.price / n : Infinity,
                similar: similarOwned(c, items),
                size: sizeHint(c, items),
                pairs: items.filter((i) => i.category !== c.category && compatible(c, i) && modestOk(i, profile.modest)).slice(0, 3),
            };
        })
        // Best value first, items you basically own already go last.
        .sort((a, b) => (a.similar.length > 0 ? 1 : 0) - (b.similar.length > 0 ? 1 : 0) || a.cpo - b.cpo),
    [items, profile]);

    const inBudget = ranked.filter((r) => r.c.price <= profile.budget);
    const list = (showOver ? ranked : inBudget).filter((r) => filter === "all" || r.c.category === filter);
    const toSell = unworn(items);

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold">{t("shop.title")}</h1>
                <p className="text-[#636E72] mt-1">{t("shop.subtitle", { budget: profile.budget })}</p>
            </div>

            {items.length === 0 && (
                <p className="text-sm bg-amber-50 text-amber-900 rounded-2xl p-4">{t("shop.addFirst")}</p>
            )}

            <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                <Chip selected={filter === "all"} onClick={() => setFilter("all")}>{t("wardrobe.all")}</Chip>
                {CATEGORIES.filter((c) => c !== "headwear" || profile.headwear !== "never").filter((c) => c !== "dress" || profile.wear !== "men").map((c) => <Chip key={c} selected={filter === c} onClick={() => setFilter(c)}>{t(`cat.${c}`)}</Chip>)}
            </div>

            <ul className="grid sm:grid-cols-2 gap-4">
                {list.map(({ c, n, cpo, similar, size, pairs }) => (
                    <li key={c.id}>
                        <Card className="h-full flex flex-col gap-4">
                            <div className="flex gap-4">
                                <div className="w-24 h-28 shrink-0 rounded-2xl bg-[#F4F7F6] flex items-center justify-center"><GarmentArt item={c} className="w-20 h-20" /></div>
                                <div className="min-w-0">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#636E72]">{c.brand}</p>
                                    <p className="font-semibold leading-tight">{c.name}</p>
                                    <p className="text-xl font-bold mt-1">€{c.price}</p>
                                </div>
                            </div>

                            <div className="space-y-2 text-sm">
                                {similar.length > 0 ? (
                                    <p className="flex gap-2 text-amber-800 bg-amber-50 rounded-xl p-3"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{t("shop.similar", { n: similar.length })}</p>
                                ) : n > 0 ? (
                                    <p className="flex gap-2 text-emerald-800 bg-emerald-50 rounded-xl p-3"><Sparkles className="w-4 h-4 shrink-0 mt-0.5" />{t("shop.unlocks", { n, cpo: cpo.toFixed(2) })}</p>
                                ) : items.length > 0 ? (
                                    <p className="flex gap-2 text-[#636E72] bg-[#F4F7F6] rounded-xl p-3"><Tag className="w-4 h-4 shrink-0 mt-0.5" />{t("shop.noMatch")}</p>
                                ) : null}
                                {size && (
                                    <p className="flex gap-2 text-[#1A2E4C]"><Ruler className="w-4 h-4 shrink-0 mt-0.5 text-[#FF7F50]" />
                                        {size.fromBrand ? t("shop.sizeBrand", { size: size.size, brand: c.brand }) : t("shop.sizeUsual", { size: size.size })}
                                    </p>
                                )}
                            </div>

                            {pairs.length > 0 && similar.length === 0 && (
                                <div>
                                    <p className="text-xs font-semibold text-[#636E72] mb-2">{t("shop.pairsWith")}</p>
                                    <div className="flex gap-2">
                                        {pairs.map((p) => <ItemVisual key={p.id} item={p} className="w-14 h-16 rounded-xl" />)}
                                    </div>
                                </div>
                            )}

                            <a href={findInStoresUrl(c)} target="_blank" rel="noopener noreferrer" className={buttonClass(similar.length ? "outline" : "primary", "mt-auto w-full")}>
                                {t("shop.find")} <ExternalLink className="w-4 h-4" />
                            </a>
                        </Card>
                    </li>
                ))}
            </ul>

            {inBudget.length < ranked.length && (
                <button type="button" onClick={() => setShowOver(!showOver)} className="w-full text-sm font-semibold text-[#636E72] underline py-2">
                    {showOver ? t("shop.hideOver") : t("shop.showOver", { n: ranked.length - inBudget.length })}
                </button>
            )}
            <p className="text-xs text-[#636E72] text-center">{t("shop.demoNote")}</p>

            {toSell.length > 0 && (
                <Card className="space-y-3">
                    <h2 className="text-lg font-bold">{t("sell.title")}</h2>
                    <p className="text-sm text-[#636E72]">{t("sell.body", { n: toSell.length })}</p>
                    <ul className="space-y-2">
                        {toSell.slice(0, 4).map((i) => (
                            <li key={i.id} className="flex items-center gap-3">
                                <ItemVisual item={i} className="w-12 h-14 rounded-xl" />
                                <span className="flex-1 text-sm font-semibold">{i.name || `${t(`color.${i.color}`)} ${t(`cat.${i.category}`)}`}</span>
                                <a href={sellUrl(i.name || `${i.color} ${i.category}`)} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "!min-h-10 text-sm")}>{t("sell.cta")}</a>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </div>
    );
}
