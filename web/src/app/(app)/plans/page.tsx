"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarPlus, ChevronDown, CloudRain, Sparkles, Trash2, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import { useForecast } from "@/lib/use-forecast";
import { addDays, eventContext, parseIcs, type PlanEvent } from "@/lib/events";
import { MOODS, missingBasics, suggestOutfits } from "@/lib/stylist";
import { newId } from "@/lib/wardrobe";
import { ItemVisual } from "@/components/garment-art";
import { Button, Card, Chip } from "@/components/ui-kit";
import { OutfitOptions } from "@/components/outfit-options";
import { RecommendSheet } from "@/components/recommend-sheet";

function EventCard({ e, open, onToggle }: { e: PlanEvent; open: boolean; onToggle: () => void }) {
    const { t, items, profile, events, saveEvents, markWorn } = useStore();
    const { forecast } = useForecast(profile.city);
    const update = (patch: Partial<PlanEvent>) => saveEvents(events.map((x) => (x.id === e.id ? { ...x, ...patch } : x)));

    const { ctx, tempC, rain, fromForecast } = eventContext(e, forecast, profile);
    const outfits = useMemo(() => (open ? suggestOutfits(items, ctx, 0, 3) : []), [open, items, ctx]);
    const chosenItems = (e.chosen ?? []).map((id) => items.find((i) => i.id === id)).filter((i) => !!i);

    return (
        <Card className="space-y-4">
            <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-start gap-3 text-start">
                <div className="flex-1 min-w-0">
                    <p className="font-bold leading-tight">{e.title}</p>
                    <p className="text-sm text-[#636E72] mt-1 flex flex-wrap items-center gap-x-2">
                        <span>{t(`event.${e.type}`)}</span>·<span>{t(`time.${e.time}`)}</span>·
                        <span>{tempC !== null ? `${tempC}°` : t(`band.${ctx.band}`)}{!fromForecast && tempC === null ? ` ${t("plans.estimate")}` : ""}</span>
                        {rain && <CloudRain className="w-4 h-4 text-blue-600" aria-label={t("today.rain")} />}
                        {e.source === "calendar" && <span className="text-xs bg-[#F4F7F6] px-2 py-0.5 rounded-full">{t("plans.fromCalendar")}</span>}
                    </p>
                </div>
                {chosenItems.length > 0 && !open && (
                    <div className="flex -space-x-3 rtl:space-x-reverse">
                        {chosenItems.slice(0, 3).map((i) => <ItemVisual key={i.id} item={i} className="w-10 h-12 rounded-lg ring-2 ring-white" />)}
                    </div>
                )}
                <ChevronDown className={`w-5 h-5 shrink-0 text-[#636E72] transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="space-y-4">
                    <div>
                        <p className="text-sm font-semibold text-[#636E72] mb-2">{t("plans.feel")}</p>
                        <div className="flex flex-wrap gap-2">
                            {MOODS.map((m) => <Chip key={m} selected={e.mood === m} onClick={() => update({ mood: m, chosen: undefined })}>{t(`mood.${m}`)}</Chip>)}
                        </div>
                    </div>
                    {outfits.length ? (
                        <OutfitOptions key={e.mood} outfits={outfits} rain={rain} chosenIds={e.chosen} chooseLabel={t("plans.choose")}
                            onChoose={(o) => {
                                const ids = o.items.map((i) => i.id);
                                update({ chosen: ids });
                                if (e.date === addDays(0)) markWorn(ids);
                            }} />
                    ) : <p className="text-sm text-[#636E72]">{t("rec.none")}</p>}
                    <button type="button" onClick={() => saveEvents(events.filter((x) => x.id !== e.id))} className="flex items-center gap-2 text-sm font-semibold text-[#636E72] hover:text-red-600">
                        <Trash2 className="w-4 h-4" />{t("plans.remove")}
                    </button>
                </div>
            )}
        </Card>
    );
}

export default function PlansPage() {
    const { t, lang, items, profile, events, saveEvents } = useStore();
    const [recommending, setRecommending] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ key: string; n?: number } | null>(null);
    const [showHelp, setShowHelp] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const upcoming = events.filter((e) => e.date >= addDays(0));
    const firstId = upcoming[0]?.id ?? null;
    const missing = missingBasics(items, profile.modest);

    const importIcs = async (file?: File) => {
        if (!file) return;
        try {
            const parsed = parseIcs(await file.text());
            const fresh = parsed.filter((p) => !events.some((e) => e.date === p.date && e.title === p.title));
            saveEvents([...events, ...fresh.map((p) => ({ ...p, id: newId() }))]);
            setNotice(fresh.length ? { key: "plans.imported", n: fresh.length } : { key: "plans.importedNone" });
        } catch {
            setNotice({ key: "plans.importError" });
        }
        if (fileRef.current) fileRef.current.value = "";
    };

    const dayLabel = (iso: string) =>
        iso === addDays(0) ? t("rec.today") : iso === addDays(1) ? t("rec.tomorrow")
            : new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "ar" ? "ar" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

    const groups = upcoming.reduce<Record<string, PlanEvent[]>>((acc, e) => { (acc[e.date] ??= []).push(e); return acc; }, {});

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold">{t("plans.title")}</h1>
                <p className="text-[#636E72] mt-1">{t("plans.subtitle")}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
                <Button variant="accent" className="!min-h-14 text-base" onClick={() => setRecommending(true)}><Sparkles className="w-5 h-5" />{t("rec.cta")}</Button>
                <Button variant="outline" className="!min-h-14 text-base" onClick={() => fileRef.current?.click()}><Upload className="w-5 h-5" />{t("plans.import")}</Button>
                <input ref={fileRef} type="file" accept=".ics,text/calendar" className="sr-only" onChange={(e) => importIcs(e.target.files?.[0])} />
            </div>
            <button type="button" onClick={() => setShowHelp(!showHelp)} className="text-sm font-semibold text-[#636E72] underline">{t("plans.howImport")}</button>
            {showHelp && <p className="text-sm text-[#636E72] bg-white rounded-2xl p-4 border border-[#1A2E4C]/5 whitespace-pre-line">{t("plans.importHelp")}</p>}
            {notice && <p role="status" className="text-sm font-semibold bg-emerald-50 text-emerald-800 rounded-2xl p-3">{t(notice.key, { n: notice.n ?? 0 })}</p>}
            {missing.length > 0 && <p className="text-sm bg-amber-50 text-amber-900 rounded-2xl p-4">{t("rec.needClothes")}</p>}

            {upcoming.length === 0 ? (
                <Card className="text-center py-10 space-y-3">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-[#FF7F50]/10 flex items-center justify-center"><CalendarPlus className="w-8 h-8 text-[#FF7F50]" /></div>
                    <h2 className="text-xl font-bold">{t("plans.emptyTitle")}</h2>
                    <p className="text-[#636E72] max-w-md mx-auto">{t("plans.emptyBody")}</p>
                </Card>
            ) : (
                Object.entries(groups).map(([date, list]) => (
                    <section key={date} className="space-y-3">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-[#636E72]">{dayLabel(date)}</h2>
                        {list.map((e) => (
                            <EventCard key={e.id} e={e} open={(openId ?? firstId) === e.id} onToggle={() => setOpenId((openId ?? firstId) === e.id ? "none" : e.id)} />
                        ))}
                    </section>
                ))
            )}

            <RecommendSheet open={recommending} onClose={() => setRecommending(false)} />
        </div>
    );
}
