"use client";

import { ExternalLink, ShoppingBag } from "lucide-react";
import { useStore } from "@/lib/store";
import { findInStores } from "@/lib/catalog";
import { detailName } from "@/lib/details";
import type { GapIdea } from "@/lib/gaps";
import { ItemVisual } from "./item-visual";

/** A short shopping list: what's missing to make an outfit perfect, with a store link each. */
export function MissingPieces({ ideas, title }: { ideas: GapIdea[]; title: string }) {
    const { t, label, lang, profile, region } = useStore();
    if (!ideas.length) return null;
    return (
        <div className="rounded-2xl bg-[#FFF4EE] p-3 space-y-3">
            <p className="flex items-center gap-2 text-sm font-bold text-[#C4542C]"><ShoppingBag className="w-4 h-4" />{title}</p>
            <ul className="space-y-2">
                {ideas.map(({ item, missing, brands }) => {
                    const store = findInStores(item, region, profile.budget, brands[0]?.brand.name)[0];
                    return (
                        <li key={item.id} className="flex items-center gap-3">
                            <ItemVisual item={item} compact className="w-12 h-14 rounded-xl shrink-0" />
                            <div className="flex-1 min-w-0">
                                {missing && <p className="text-[11px] font-bold text-[#FF7F50]">{t(`shop.missing.${missing}`)}</p>}
                                <p className="text-sm font-semibold leading-tight">{label(item)}{item.fit ? ` · ${detailName("fit", item.fit, lang)}` : ""}{brands[0] ? ` · ${brands[0].brand.name}` : ""}</p>
                            </div>
                            <a href={store.url} target="_blank" rel="noopener noreferrer" aria-label={t("shop.findIn", { store: store.name })}
                                className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#1A2E4C] bg-white rounded-full px-3 py-2 border border-[#1A2E4C]/10">
                                {store.name} <ExternalLink className="w-3 h-3" />
                            </a>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
