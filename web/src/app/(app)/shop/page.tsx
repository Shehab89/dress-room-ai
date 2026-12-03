"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Ruler, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { findInStoresUrl, sellUrl } from "@/lib/catalog";
import { gapIdeas } from "@/lib/gaps";
import { unworn } from "@/lib/stylist";
import { CATEGORIES, type Category } from "@/lib/wardrobe";
import { ItemVisual } from "@/components/item-visual";
import { Card, Chip, buttonClass } from "@/components/ui-kit";

export default function ShopPage() {
    const { t, label, items, profile } = useStore();
    const [filter, setFilter] = useState<Category | "all">("all");

    const ideas = useMemo(() => gapIdeas(items, profile), [items, profile]);
    const list = ideas.filter((r) => filter === "all" || r.item.category === filter);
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

            {items.length > 0 && ideas.length === 0 && (
                <p className="text-sm bg-emerald-50 text-emerald-800 rounded-2xl p-4">{t("shop.complete")}</p>
            )}

            <ul className="grid sm:grid-cols-2 gap-4">
                {list.map(({ item, n, size, pairs }) => (
                    <li key={item.id}>
                        <Card className="h-full flex flex-col gap-4">
                            <div className="flex gap-4">
                                <ItemVisual item={item} className="w-24 h-28 shrink-0 rounded-2xl" />
                                <div className="min-w-0 space-y-2">
                                    <p className="font-semibold leading-tight">{label(item)}</p>
                                    <p className="flex gap-2 text-sm text-emerald-800"><Sparkles className="w-4 h-4 shrink-0 mt-0.5" />{t("shop.makes", { n })}</p>
                                    {size && (
                                        <p className="flex gap-2 text-sm text-[#1A2E4C]"><Ruler className="w-4 h-4 shrink-0 mt-0.5 text-[#FF7F50]" />{t("shop.sizeUsual", { size: size.size })}</p>
                                    )}
                                </div>
                            </div>

                            {pairs.length > 0 && (
                                <div>
                                    <p className="text-xs font-semibold text-[#636E72] mb-2">{t("shop.pairsWith")}</p>
                                    <div className="flex gap-2">
                                        {pairs.map((p) => <ItemVisual key={p.id} item={p} compact className="w-14 h-16 rounded-xl" />)}
                                    </div>
                                </div>
                            )}

                            <a href={findInStoresUrl(item, profile.budget)} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "mt-auto w-full")}>
                                {t("shop.find")} <ExternalLink className="w-4 h-4" />
                            </a>
                        </Card>
                    </li>
                ))}
            </ul>
            {ideas.length > 0 && <p className="text-xs text-[#636E72] text-center">{t("shop.realNote", { budget: profile.budget })}</p>}

            {toSell.length > 0 && (
                <Card className="space-y-3">
                    <h2 className="text-lg font-bold">{t("sell.title")}</h2>
                    <p className="text-sm text-[#636E72]">{t("sell.body", { n: toSell.length })}</p>
                    <ul className="space-y-2">
                        {toSell.slice(0, 4).map((i) => (
                            <li key={i.id} className="flex items-center gap-3">
                                <ItemVisual item={i} compact className="w-12 h-14 rounded-xl" />
                                <span className="flex-1 text-sm font-semibold">{label(i)}</span>
                                <a href={sellUrl(label(i))} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "!min-h-10 text-sm")}>{t("sell.cta")}</a>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </div>
    );
}
