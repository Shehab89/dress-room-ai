"use client";

import { useEffect, useState } from "react";
import { Plus, Shirt } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATEGORIES, daysSince, type Category, type Item } from "@/lib/wardrobe";
import { sampleWardrobe } from "@/lib/catalog";
import { ItemVisual } from "@/components/garment-art";
import { Button, Card, Chip } from "@/components/ui-kit";
import { AddItemsSheet, EditItemSheet } from "@/components/item-editor";

export default function WardrobePage() {
    const { t, lang, items, addItems, profile } = useStore();
    const [filter, setFilter] = useState<Category | "all">("all");
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<Item | null>(null);

    // "/wardrobe?add=1" (end of setup) opens the add sheet straight away.
    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("add") === "1") {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the URL once on mount
            setAdding(true);
            window.history.replaceState(null, "", "/wardrobe");
        }
    }, []);

    const cats = CATEGORIES.filter((c) => c !== "hijab" || profile.hijab || items.some((i) => i.category === "hijab"));
    const shown = filter === "all" ? items : items.filter((i) => i.category === filter);

    return (
        <div className="space-y-5">
            <div className="flex items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold">{t("wardrobe.title")}</h1>
                    <p className="text-[#636E72] mt-1">{t("wardrobe.count", { n: items.length })}</p>
                </div>
                <Button variant="accent" onClick={() => setAdding(true)}><Plus className="w-5 h-5" />{t("wardrobe.add")}</Button>
            </div>

            {items.length > 0 && (
                <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                    <Chip selected={filter === "all"} onClick={() => setFilter("all")}>{t("wardrobe.all")}</Chip>
                    {cats.map((c) => {
                        const n = items.filter((i) => i.category === c).length;
                        return <Chip key={c} selected={filter === c} onClick={() => setFilter(c)}>{t(`cat.${c}`)} · {n}</Chip>;
                    })}
                </div>
            )}

            {items.length === 0 ? (
                <Card className="text-center py-12 space-y-4">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FF7F50]/10 flex items-center justify-center"><Shirt className="w-8 h-8 text-[#FF7F50]" /></div>
                    <h2 className="text-xl font-bold">{t("wardrobe.emptyTitle")}</h2>
                    <p className="text-[#636E72] max-w-md mx-auto">{t("wardrobe.emptyBody")}</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button variant="accent" onClick={() => setAdding(true)}>{t("wardrobe.addFirst")}</Button>
                        <Button variant="outline" onClick={() => addItems(sampleWardrobe(lang))}>{t("today.trySample")}</Button>
                    </div>
                </Card>
            ) : (
                <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {shown.map((i) => {
                        const last = daysSince(i.wornDates[0]);
                        return (
                            <li key={i.id}>
                                <button type="button" onClick={() => setEditing(i)} className="w-full text-start group">
                                    <ItemVisual item={i} className="w-full aspect-[4/5] rounded-2xl group-hover:ring-2 ring-[#FF7F50] transition" />
                                    <p className="mt-2 text-sm font-semibold leading-tight">{i.name || `${t(`color.${i.color}`)} ${t(`cat.${i.category}`)}`}</p>
                                    <p className="text-xs text-[#636E72]">
                                        {[i.brand, i.size].filter(Boolean).join(" · ")}
                                        {i.brand || i.size ? " · " : ""}
                                        {last === null ? t("wardrobe.neverWorn") : last === 0 ? t("wardrobe.wornToday") : last === 1 ? t("wardrobe.wornYesterday") : t("wardrobe.wornAgo", { n: last })}
                                    </p>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            <AddItemsSheet open={adding} onClose={() => setAdding(false)} />
            <EditItemSheet item={editing} onClose={() => setEditing(null)} />
        </div>
    );
}
