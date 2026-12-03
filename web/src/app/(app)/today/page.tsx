"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CloudRain, MapPin, MessageCircle, Shuffle, Sparkles, Shirt, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getWeather, type Weather } from "@/lib/weather";
import { missingBasics, occasionContext, outfitsUnlocked, suggestOutfits, tempBand, type TempBand, modestOk } from "@/lib/stylist";
import { CATALOG, forWearer, sampleWardrobe } from "@/lib/catalog";
import { OCCASIONS, type Occasion } from "@/lib/wardrobe";
import { ItemVisual, GarmentArt } from "@/components/garment-art";
import { Button, Card, Chip } from "@/components/ui-kit";
import { AddItemsSheet } from "@/components/item-editor";
import { PreviewSheet } from "@/components/preview-sheet";
import { RecommendSheet } from "@/components/recommend-sheet";
import { addDays } from "@/lib/events";

const BANDS: TempBand[] = ["cold", "cool", "mild", "hot"];

function greetingKey() {
    const h = new Date().getHours();
    return h < 12 ? "today.morning" : h < 18 ? "today.afternoon" : "today.evening";
}

export default function TodayPage() {
    const { t, lang, profile, items, addItems, markWorn, events } = useStore();
    const [weather, setWeather] = useState<Weather | null>(null);
    const [weatherFailed, setWeatherFailed] = useState(false);
    const [band, setBand] = useState<TempBand>("cool");
    const [bandTouched, setBandTouched] = useState(false);
    const [occasion, setOccasion] = useState<Occasion>("everyday");
    const [seed, setSeed] = useState(0);
    const [worn, setWorn] = useState(false);
    const [adding, setAdding] = useState(false);
    const [previewing, setPreviewing] = useState(false);
    const [recommending, setRecommending] = useState(false);
    const nextPlan = events.find((e) => e.date >= addDays(0));

    useEffect(() => {
        if (!profile.city) return;
        const ctrl = new AbortController();
        getWeather(profile.city, ctrl.signal)
            .then((w) => { setWeather(w); setWeatherFailed(false); })
            .catch((e) => { if ((e as Error).name !== "AbortError") setWeatherFailed(true); });
        return () => ctrl.abort();
    }, [profile.city]);

    const effectiveBand = weather && !bandTouched ? tempBand(weather.tempC) : band;

    const missing = missingBasics(items, profile.modest);
    const outfits = useMemo(
        () => (missing.length ? [] : suggestOutfits(items, { band: effectiveBand, ...occasionContext(occasion), profile }, 0, 12)),
        [items, effectiveBand, occasion, profile, missing.length],
    );
    // "Another idea" walks down the ranked list, then wraps around.
    const outfit = outfits.length ? outfits[seed % outfits.length] : undefined;
    const onlyOne = outfits.length === 1;

    // Best "complete the look" pick: in budget, allowed, not a duplicate, unlocks most outfits per euro.
    const pick = useMemo(() => {
        if (missing.length) return null;
        const scored = CATALOG
            .filter((c) => c.price <= profile.budget && modestOk(c, profile.modest) && forWearer(c, profile.wear) && (c.category !== "headwear" || profile.headwear !== "never"))
            .filter((c) => !items.some((i) => i.category === c.category && i.color === c.color))
            .map((c) => ({ c, n: outfitsUnlocked(c, items, profile.modest) }))
            .filter((x) => x.n > 0)
            .sort((a, b) => a.c.price / a.n - b.c.price / b.n);
        return scored[0] ?? null;
    }, [items, profile, missing.length]);

    const shareText = outfit
        ? `${t("share.intro")}\n${outfit.items.map((i) => `• ${i.name ?? `${t(`color.${i.color}`)} ${t(`cat.${i.category}`)}`}`).join("\n")}`
        : "";

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold">{profile.name ? t(`${greetingKey()}Name`, { name: profile.name }) : t(greetingKey())}</h1>
                <p className="text-[#636E72] mt-1">{t("today.subtitle")}</p>
            </div>

            {/* Context: weather + occasion */}
            <Card className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {weather ? (
                        <p className="flex items-center gap-2 font-semibold">
                            <span className="text-3xl font-bold">{weather.tempC}°</span>
                            <span className="text-sm text-[#636E72] leading-tight">
                                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{profile.city?.name.split(",")[0]}</span>
                                {t("today.minmax", { min: weather.minC, max: weather.maxC })}
                            </span>
                            {weather.rain && <span className="flex items-center gap-1 text-sm bg-blue-50 text-blue-700 px-2 py-1 rounded-full"><CloudRain className="w-4 h-4" />{t("today.rain")}</span>}
                        </p>
                    ) : (
                        <p className="text-sm text-[#636E72]">
                            {profile.city && !weatherFailed ? t("today.loadingWeather") : weatherFailed ? t("today.weatherFailed") : <>{t("today.noCity")} <Link href="/me" className="font-semibold text-[#FF7F50] underline">{t("today.addCity")}</Link></>}
                        </p>
                    )}
                </div>
                <div>
                    <p className="text-sm font-semibold text-[#636E72] mb-2">{t("today.howWarm")}</p>
                    <div className="flex flex-wrap gap-2">
                        {BANDS.map((b) => <Chip key={b} selected={effectiveBand === b} onClick={() => { setBand(b); setBandTouched(true); setSeed(0); setWorn(false); }}>{t(`band.${b}`)}</Chip>)}
                    </div>
                </div>
                <div>
                    <p className="text-sm font-semibold text-[#636E72] mb-2">{t("today.whatsOn")}</p>
                    <div className="flex flex-wrap gap-2">
                        {OCCASIONS.map((o) => <Chip key={o} selected={occasion === o} onClick={() => { setOccasion(o); setSeed(0); setWorn(false); }}>{t(`occasion.${o}`)}</Chip>)}
                    </div>
                </div>
            </Card>

            {/* Empty state: help people get value in under a minute */}
            {missing.length > 0 && (
                <Card className="text-center py-10 space-y-4">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FF7F50]/10 flex items-center justify-center"><Shirt className="w-8 h-8 text-[#FF7F50]" /></div>
                    <h2 className="text-xl font-bold">{items.length ? t("today.needMore") : t("today.emptyTitle")}</h2>
                    <p className="text-[#636E72] max-w-md mx-auto">
                        {items.length ? t("today.missing", { list: missing.map((m) => t(`cat.${m}`)).join(t("common.and")) }) : t("today.emptyBody")}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button variant="accent" onClick={() => setAdding(true)}>{t("today.addClothes")}</Button>
                        {!items.length && <Button variant="outline" onClick={() => addItems(sampleWardrobe(lang, profile.wear))}>{t("today.trySample")}</Button>}
                    </div>
                </Card>
            )}

            {outfit && (
                <AnimatePresence mode="wait">
                    <motion.div key={outfit.items.map((i) => i.id).join()} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                        <Card className="space-y-5">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-bold flex items-center gap-2"><Sparkles className="w-5 h-5 text-[#FF7F50]" />{t("today.yourOutfit")}</h2>
                                <span className="text-xs font-semibold text-[#636E72] bg-[#F4F7F6] px-3 py-1 rounded-full whitespace-nowrap">{t(`occasion.${occasion}`)}</span>
                            </div>
                            <ul className={`grid gap-3 ${outfit.items.length > 3 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3"}`}>
                                {outfit.items.map((i) => (
                                    <li key={i.id} className="space-y-1.5">
                                        <ItemVisual item={i} className="w-full aspect-[4/5] rounded-2xl" />
                                        <p className="text-sm font-semibold leading-tight">{i.name || `${t(`color.${i.color}`)} ${t(`cat.${i.category}`)}`}</p>
                                        <p className="text-xs text-[#636E72]">{t(`cat.${i.category}`)}</p>
                                    </li>
                                ))}
                            </ul>
                            <ul className="space-y-1.5 text-sm text-[#636E72]">
                                {outfit.reasons.map((r) => <li key={r} className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{t(r)}</li>)}
                                {onlyOne && <li className="flex gap-2 text-amber-800"><Shirt className="w-4 h-4 shrink-0 mt-0.5" />{t("today.onlyOne")}</li>}
                                {weather?.rain && <li className="flex gap-2"><CloudRain className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />{t("why.rain")}</li>}
                            </ul>
                            {worn ? (
                                <p role="status" className="text-center font-semibold text-emerald-700 bg-emerald-50 rounded-2xl py-3">{t("today.enjoy")}</p>
                            ) : (
                                <div className="grid grid-cols-2 sm:flex gap-3">
                                    <Button variant="accent" className="col-span-2 sm:flex-1" onClick={() => { markWorn(outfit.items.map((i) => i.id)); setWorn(true); }}>
                                        <Check className="w-5 h-5" />{t("today.wearThis")}
                                    </Button>
                                    <Button variant="outline" className="text-sm px-3" disabled={onlyOne} onClick={() => setSeed(seed + 1)}><Shuffle className="w-4 h-4 shrink-0" />{t("today.another")}</Button>
                                    <Button variant="outline" className="text-sm px-3" onClick={() => setPreviewing(true)}><Sparkles className="w-4 h-4 shrink-0" />{t("today.seeOnMe")}</Button>
                                </div>
                            )}
                            <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2 text-sm font-semibold text-[#25A244] py-1">
                                <MessageCircle className="w-4 h-4" />{t("today.askFriend")}
                            </a>
                        </Card>
                    </motion.div>
                </AnimatePresence>
            )}

            {/* Something special coming up? */}
            <Card className="flex flex-col sm:flex-row sm:items-center gap-4 !bg-[#1A2E4C] text-white border-none">
                <div className="flex-1">
                    <p className="font-bold text-lg">{t("today.recTitle")}</p>
                    {nextPlan ? (
                        <Link href="/plans" className="text-sm text-white/80 underline">{t("today.nextPlan", { title: nextPlan.title, when: nextPlan.date === addDays(0) ? t("rec.today") : nextPlan.date === addDays(1) ? t("rec.tomorrow") : nextPlan.date.slice(5).split("-").reverse().join("/") })}</Link>
                    ) : <p className="text-sm text-white/80">{t("today.recBody")}</p>}
                </div>
                <Button variant="accent" onClick={() => setRecommending(true)}><Sparkles className="w-4 h-4" />{t("rec.cta")}</Button>
            </Card>

            {pick && (
                <Link href="/shop" className="block">
                    <Card className="flex items-center gap-4 hover:border-[#FF7F50]/40 transition-colors">
                        <div className="w-20 h-24 shrink-0 rounded-2xl bg-[#F4F7F6] flex items-center justify-center"><GarmentArt item={pick.c} className="w-16 h-16" /></div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#FF7F50]">{t("today.completeLook")}</p>
                            <p className="font-semibold mt-1">{pick.c.brand} · {pick.c.name} · €{pick.c.price}</p>
                            <p className="text-sm text-[#636E72]">{t("shop.unlocks", { n: pick.n, cpo: (pick.c.price / pick.n).toFixed(2) })}</p>
                        </div>
                        <ArrowRight className="w-5 h-5 text-[#636E72] rtl:rotate-180" />
                    </Card>
                </Link>
            )}

            <AddItemsSheet open={adding} onClose={() => setAdding(false)} />
            <RecommendSheet open={recommending} onClose={() => setRecommending(false)} />
            {outfit && <PreviewSheet open={previewing} onClose={() => setPreviewing(false)} items={outfit.items} />}
        </div>
    );
}
