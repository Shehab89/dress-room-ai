"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ExternalLink, Ruler, Sparkles, Thermometer, Wand2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { findInStores, sellLink } from "@/lib/catalog";
import { detailName } from "@/lib/details";
import { completeOutfitIdeas, gapIdeas, type StylistNote } from "@/lib/gaps";
import { material } from "@/lib/clothing-db";
import { MOODS, seasonBand, tempBand, unworn, type Mood, type TempBand } from "@/lib/stylist";
import { getWeather } from "@/lib/weather";
import { CATEGORIES, OCCASIONS, type Category, type Item, type Occasion } from "@/lib/wardrobe";
import { ItemVisual } from "@/components/item-visual";
import { Button, Card, Chip, buttonClass } from "@/components/ui-kit";
import { PreviewSheet } from "@/components/preview-sheet";

export default function ShopPage() {
    const { t, label, lang, items, profile, region, money } = useStore();
    const [filter, setFilter] = useState<Category | "all">("all");
    // A shop idea tried on with the look it completes; more store pieces can be added in the sheet.
    const [trying, setTrying] = useState<{ pairs: Item[]; extras: Item[] } | null>(null);
    const [occasion, setOccasion] = useState<Occasion>("everyday");
    const [mood, setMood] = useState<Mood | undefined>();

    // Ideas are for today's weather in the user's city, or for the season when no city is set.
    const [temp, setTemp] = useState<number | null>(null);
    useEffect(() => {
        if (!profile.city) return;
        const ctrl = new AbortController();
        getWeather(profile.city, ctrl.signal).then((w) => setTemp(w.feelsC)).catch(() => {});
        return () => ctrl.abort();
    }, [profile.city]);
    const band: TempBand = temp !== null ? tempBand(temp) : seasonBand(new Date(), profile.city?.lat);
    // Stylist first: what your own best outfits are missing, then pieces that open up new outfits.
    const ideas = useMemo(() => {
        const complete = completeOutfitIdeas(items, profile, band, occasion, mood);
        const types = new Set(complete.map((i) => i.item.type));
        return [...complete, ...gapIdeas(items, profile, band, 16, occasion, mood).filter((i) => !types.has(i.item.type))];
    }, [items, profile, band, occasion, mood]);
    const names = (list: Item[] = []) => list.map((p) => label(p)).join(lang === "ar" ? "، " : ", ");
    const noteText = (n: StylistNote) => t(n.key, {
        color: n.color ? t(`color.${n.color}`) : "",
        material: n.material ? (material(n.material)?.[lang] ?? n.material) : "",
        with: names(n.with),
        piece: n.piece ? label(n.piece) : "",
        fit: n.fit ? detailName("fit", n.fit, lang) : "",
    });
    const bandName = t(`band.${band}`).replace(/\s*\(.*\)\s*$/, "");
    const list = ideas.filter((r) => filter === "all" || r.item.category === filter);
    const toSell = unworn(items);

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold">{t("shop.title")}</h1>
                <p className="text-[#636E72] mt-1">{t("shop.subtitle", { budget: money(profile.budget) })}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold bg-white rounded-full px-3 py-1.5 border border-[#1A2E4C]/10">
                    <Thermometer className="w-4 h-4 text-[#FF7F50]" />
                    {temp !== null && profile.city
                        ? t("shop.forToday", { temp, city: profile.city.name.split(",")[0], band: bandName })
                        : t("shop.forSeason", { band: bandName })}
                </p>
            </div>

            {items.length === 0 && (
                <p className="text-sm bg-amber-50 text-amber-900 rounded-2xl p-4">{t("shop.addFirst")}</p>
            )}

            <div className="space-y-2">
                <p className="text-sm font-semibold">{t("shop.occasion")}</p>
                <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                    {OCCASIONS.map((o) => <Chip key={o} selected={occasion === o} onClick={() => setOccasion(o)}>{t(`occasion.${o}`)}</Chip>)}
                </div>
                <p className="text-sm font-semibold">{t("shop.mood")}</p>
                <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                    <Chip selected={!mood} onClick={() => setMood(undefined)}>{t("shop.moodAny")}</Chip>
                    {MOODS.map((m) => <Chip key={m} selected={mood === m} onClick={() => setMood(m)}>{t(`mood.${m}`)}</Chip>)}
                </div>
            </div>

            <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                <Chip selected={filter === "all"} onClick={() => setFilter("all")}>{t("wardrobe.all")}</Chip>
                {CATEGORIES.filter((c) => c !== "headwear" || profile.headwear !== "never").map((c) => <Chip key={c} selected={filter === c} onClick={() => setFilter(c)}>{t(`cat.${c}`)}</Chip>)}
            </div>

            {items.length > 0 && ideas.length === 0 && (
                <p className="text-sm bg-emerald-50 text-emerald-800 rounded-2xl p-4">{t("shop.complete")}</p>
            )}

            <ul className="grid sm:grid-cols-2 gap-4">
                {list.map(({ item, n, size, pairs, fills, brands, missing, replaces, notes }) => (
                    <li key={item.id}>
                        <Card className="h-full flex flex-col gap-4">
                            <div className="flex gap-4">
                                <ItemVisual item={item} className="w-24 h-28 shrink-0 rounded-2xl" />
                                <div className="min-w-0 space-y-2">
                                    {missing && <p className="text-xs font-bold uppercase tracking-wide text-[#FF7F50]">{t(`shop.missing.${missing}`)}</p>}
                                    <p className="font-semibold leading-tight">{label(item)}{item.fit ? ` · ${detailName("fit", item.fit, lang)}` : ""}</p>
                                    {fills && <p className="flex gap-2 text-sm font-semibold text-amber-800"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{t(`shop.fills.${fills}`)}</p>}
                                    {n > 0 && <p className="flex gap-2 text-sm text-emerald-800"><Sparkles className="w-4 h-4 shrink-0 mt-0.5" />{t("shop.makes", { n })}</p>}
                                </div>
                            </div>

                            {notes.length > 0 && (
                                <div className="rounded-2xl bg-[#FFF4EE] px-3 py-2.5">
                                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#C4542C] mb-1"><Wand2 className="w-3.5 h-3.5" />{t("shop.stylist")}</p>
                                    <ul className="space-y-1 text-sm text-[#2D3436] list-disc ps-4">
                                        {notes.map((n, k) => <li key={k}>{noteText(n)}</li>)}
                                    </ul>
                                </div>
                            )}

                            <dl className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-xl bg-[#F4F7F6] px-2 py-2">
                                    <dt className="text-[11px] text-[#636E72]">{t("shop.brand")}</dt>
                                    <dd className="text-sm font-bold leading-tight">{brands[0]?.brand.name ?? "—"}</dd>
                                </div>
                                <div className="rounded-xl bg-[#F4F7F6] px-2 py-2">
                                    <dt className="text-[11px] text-[#636E72]">{t("shop.color")}</dt>
                                    <dd className="text-sm font-bold leading-tight">{t(`color.${item.color}`)}</dd>
                                </div>
                                <div className="rounded-xl bg-[#F4F7F6] px-2 py-2">
                                    <dt className="text-[11px] text-[#636E72] flex items-center justify-center gap-1"><Ruler className="w-3 h-3 text-[#FF7F50]" />{t("shop.size")}</dt>
                                    <dd className="text-sm font-bold leading-tight">{size?.size ?? "—"}</dd>
                                </div>
                            </dl>
                            {brands.length > 0 && (
                                <p className="text-xs text-[#636E72] -mt-2">
                                    {brands[0].owned ? t("shop.brandOwned", { brand: brands[0].brand.name }) : t("shop.brandTier", { budget: money(profile.budget) })}
                                    {size?.fromBrand ? ` ${t("shop.sizeFromBrand", { brand: brands[0].brand.name })}` : !size ? ` ${t("shop.noSize")}` : ""}
                                    {brands[1] ? ` ${t("shop.alsoTry", { brand: brands[1].brand.name })}` : ""}
                                </p>
                            )}

                            {pairs.length > 0 && (
                                <div>
                                    <p className="text-xs font-semibold text-[#636E72] mb-2">{missing ? t(replaces ? "shop.lookUpgraded" : "shop.lookCompleted") : t("shop.fullLook")}</p>
                                    <div className="flex flex-wrap gap-2">
                                        <div className="relative">
                                            <ItemVisual item={item} compact className="w-14 h-16 rounded-xl ring-2 ring-[#FF7F50]" />
                                            <span className="absolute -top-1.5 -end-1.5 bg-[#FF7F50] text-white text-[10px] font-bold rounded-full px-1.5">{t("shop.new")}</span>
                                        </div>
                                        {pairs.map((p) => <ItemVisual key={p.id} item={p} compact className="w-14 h-16 rounded-xl" />)}
                                    </div>
                                    <p className="text-xs text-[#636E72] mt-1.5">{[item, ...pairs].map((p) => label(p)).join(" + ")}</p>
                                    <Button variant="outline" className="w-full !min-h-10 mt-3 text-sm" onClick={() => setTrying({ pairs, extras: [item] })}>
                                        <Sparkles className="w-4 h-4 text-[#FF7F50]" />{t("shop.tryWithLook")}
                                    </Button>
                                </div>
                            )}

                            {(() => {
                                const [first, ...more] = findInStores(item, region, profile.budget, brands[0]?.brand.name);
                                return (
                                    <div className="mt-auto space-y-2">
                                        <a href={first.url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "w-full")}>
                                            {t("shop.findIn", { store: first.name })} <ExternalLink className="w-4 h-4" />
                                        </a>
                                        {more.length > 0 && (
                                            <p className="flex flex-wrap items-center gap-2 text-xs text-[#636E72]">
                                                {t("shop.orIn")}
                                                {more.map((s) => <a key={s.store} href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1A2E4C] underline underline-offset-2">{s.name}</a>)}
                                            </p>
                                        )}
                                    </div>
                                );
                            })()}
                        </Card>
                    </li>
                ))}
            </ul>
            {trying && <PreviewSheet open onClose={() => setTrying(null)} items={trying.pairs} extras={trying.extras} />}
            {ideas.length > 0 && <p className="text-xs text-[#636E72] text-center">{t("shop.realNote", { budget: money(profile.budget) })}</p>}

            {toSell.length > 0 && (
                <Card className="space-y-3">
                    <h2 className="text-lg font-bold">{t("sell.title")}</h2>
                    <p className="text-sm text-[#636E72]">{t("sell.body", { n: toSell.length })}</p>
                    <ul className="space-y-2">
                        {toSell.slice(0, 4).map((i) => (
                            <li key={i.id} className="flex items-center gap-3">
                                <ItemVisual item={i} compact className="w-12 h-14 rounded-xl" />
                                <span className="flex-1 text-sm font-semibold">{label(i)}</span>
                                <a href={sellLink(i, region).url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "!min-h-10 text-sm")}>{t("sell.ctaOn", { site: sellLink(i, region).name })}</a>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </div>
    );
}
