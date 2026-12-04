"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarCheck, CalendarPlus, ChevronDown, CloudRain, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import { useForecast } from "@/lib/use-forecast";
import { addDays, EVENT_MOOD, eventContext, mergeCalendar, nextOccasionDate, parseIcs, READY_FOR, type EventType, type PlanEvent } from "@/lib/events";
import { completeOutfitIdeasFor } from "@/lib/gaps";
import { MissingPieces } from "@/components/missing-pieces";
import { CalendarError, readGoogleCalendar } from "@/lib/google-calendar";
import { MOODS, missingBasics, suggestOutfits } from "@/lib/stylist";
import { newId } from "@/lib/wardrobe";
import { ItemVisual } from "@/components/item-visual";
import { Button, Card, Chip } from "@/components/ui-kit";
import { OutfitOptions } from "@/components/outfit-options";
import { RecommendSheet } from "@/components/recommend-sheet";

function EventCard({ e, open, onToggle }: { e: PlanEvent; open: boolean; onToggle: () => void }) {
    const { t, items, profile, events, saveEvents, markWorn } = useStore();
    const { forecast } = useForecast(profile.city);
    const update = (patch: Partial<PlanEvent>) => saveEvents(events.map((x) => (x.id === e.id ? { ...x, ...patch } : x)));

    const { ctx, tempC, rain, fromForecast } = eventContext(e, forecast, profile);
    const outfits = useMemo(() => (open ? suggestOutfits(items, ctx, 0, 3) : []), [open, items, ctx]);
    // The shopping list for this occasion: what its best outfits are missing.
    const missingFor = useMemo(() => (open ? completeOutfitIdeasFor(items, profile, ctx, 3) : []), [open, items, profile, ctx]);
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
                        {chosenItems.slice(0, 3).map((i) => <ItemVisual key={i.id} item={i} compact className="w-10 h-12 rounded-lg ring-2 ring-white" />)}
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
                    <MissingPieces ideas={missingFor} title={t("plans.shoppingList", { event: t(`event.${e.type}`) })} />
                    <button type="button" onClick={() => saveEvents(events.filter((x) => x.id !== e.id))} className="flex items-center gap-2 text-sm font-semibold text-[#636E72] hover:text-red-600">
                        <Trash2 className="w-4 h-4" />{t("plans.remove")}
                    </button>
                </div>
            )}
        </Card>
    );
}

export default function PlansPage() {
    const { t, lang, items, profile, updateProfile, events, saveEvents } = useStore();
    const googleLinked = !!profile.calendarLinked;
    const [recommending, setRecommending] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ key: string; n?: number; error?: boolean } | null>(null);
    const [syncing, setSyncing] = useState(false);
    const [showHelp, setShowHelp] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    const upcoming = events.filter((e) => e.date >= addDays(0));
    const firstId = upcoming[0]?.id ?? null;
    const missing = missingBasics(items, profile.modest);

    const importIcs = async (file?: File) => {
        if (!file) return;
        try {
            const merged = mergeCalendar(events, parseIcs(await file.text()), newId);
            saveEvents(merged.events);
            setNotice(merged.added ? { key: "plans.imported", n: merged.added } : { key: "plans.importedNone" });
        } catch {
            setNotice({ key: "plans.importError", error: true });
        }
        if (fileRef.current) fileRef.current.value = "";
    };

    const syncGoogle = async () => {
        setSyncing(true); setNotice(null);
        try {
            const merged = mergeCalendar(events, await readGoogleCalendar(), newId);
            saveEvents(merged.events);
            if (!googleLinked) updateProfile({ calendarLinked: true });
            setNotice(merged.added ? { key: "plans.imported", n: merged.added } : { key: "plans.googleUpToDate" });
        } catch (e) {
            const code = e instanceof CalendarError ? e.code : "network";
            setNotice({ key: code === "unavailable" ? "plans.googleOff" : code === "denied" ? "plans.googleDenied" : "plans.googleNetwork", error: true });
        }
        setSyncing(false);
    };

    // "Get me ready for Eid": adds the occasion to the plan (on its date when it's fixed) and opens it.
    const readyFor = (type: EventType) => {
        const { date, approx } = nextOccasionDate(type);
        const existing = events.find((x) => x.type === type && x.date >= addDays(0));
        if (existing) { setOpenId(existing.id); return; }
        const ev: PlanEvent = {
            id: newId(), title: t(`event.${type}`) + (approx ? ` (${t("plans.approxDate")})` : ""), date, time: type === "ramadan" ? "evening" : type === "travel" || type === "eid" ? "morning" : "afternoon",
            type, setting: type === "travel" ? "outdoor" : "indoor", dressCode: null, mood: EVENT_MOOD[type], source: "manual",
        };
        saveEvents([...events, ev].sort((a, b) => a.date.localeCompare(b.date)));
        setOpenId(ev.id);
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
                <Button variant="outline" className="!min-h-14 text-base" onClick={syncGoogle} disabled={syncing}>
                    {syncing ? <Loader2 className="w-5 h-5 animate-spin" /> : googleLinked ? <CalendarCheck className="w-5 h-5" /> : <CalendarPlus className="w-5 h-5" />}
                    {syncing ? t("plans.connecting") : googleLinked ? t("plans.syncGoogle") : t("plans.connectGoogle")}
                </Button>
                <input ref={fileRef} type="file" accept=".ics,text/calendar" className="sr-only" onChange={(e) => importIcs(e.target.files?.[0])} />
            </div>
            <div>
                <p className="text-sm font-bold mb-2">{t("plans.readyFor")}</p>
                <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1">
                    {READY_FOR.map((type) => <Chip key={type} selected={false} onClick={() => readyFor(type)}>{t(`event.${type}`)}</Chip>)}
                </div>
            </div>
            <p className="text-xs text-[#636E72]">{t("plans.googlePrivacy")}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 text-sm font-semibold text-[#1A2E4C] underline"><Upload className="w-4 h-4" />{t("plans.importFile")}</button>
                <button type="button" onClick={() => setShowHelp(!showHelp)} className="text-sm font-semibold text-[#636E72] underline">{t("plans.howImport")}</button>
            </div>
            {showHelp && <p className="text-sm text-[#636E72] bg-white rounded-2xl p-4 border border-[#1A2E4C]/5 whitespace-pre-line">{t("plans.importHelp")}</p>}
            {notice && <p role="status" className={`text-sm font-semibold rounded-2xl p-3 ${notice.error ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>{t(notice.key, { n: notice.n ?? 0 })}</p>}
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
