"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, CloudRain } from "lucide-react";
import { useStore } from "@/lib/store";
import { useForecast } from "@/lib/use-forecast";
import { addDays, EVENT_MOOD, EVENT_TYPES, eventContext, type EventType, type PlanEvent, type TimeOfDay } from "@/lib/events";
import { MOODS, missingBasics, suggestOutfits, type Mood, type Setting, type TempBand } from "@/lib/stylist";
import { newId, type Level } from "@/lib/wardrobe";
import { Button, Chip, Sheet, buttonClass } from "./ui-kit";
import { OutfitOptions } from "./outfit-options";
import Link from "next/link";

const EMOJI: Record<EventType, string> = {
    work: "💼", interview: "🤝", dinner: "🍽️", party: "🎉", wedding: "💍", family: "🏡", religious: "🕊️", casual: "☕", sport: "🏃", travel: "✈️", other: "✨",
    eid: "🌙", ramadan: "🏮", graduation: "🎓",
};

type Draft = Omit<PlanEvent, "id" | "source"> & { band?: TempBand };

const fresh = (): Draft => ({ title: "", date: addDays(0), time: "evening", type: "other", setting: "indoor", dressCode: null, mood: "comfortable" });

/** "Recommend for me": a few quick questions, then outfit options from the user's own wardrobe. */
export function RecommendSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { t, lang, profile, items, events, saveEvents, markWorn } = useStore();
    const { forecast } = useForecast(profile.city);
    const [step, setStep] = useState(0);
    const [d, setD] = useState<Draft>(fresh);
    const [saved, setSaved] = useState<string | null>(null);

    const hasForecast = !!forecast?.[d.date];
    // Steps: 0 type, 1 when, 2 where, 3 dress code, 4 mood, [5 temperature if no forecast], last = results
    const needsBand = !hasForecast;
    const resultsStep = needsBand ? 6 : 5;

    const close = () => { onClose(); setTimeout(() => { setStep(0); setD(fresh()); setSaved(null); }, 300); };
    const next = (patch: Partial<Draft>) => { setD({ ...d, ...patch }); setStep(step + 1); };

    const { outfits, rain, tempC } = useMemo(() => {
        if (step !== resultsStep) return { outfits: [], rain: false, tempC: null };
        const { ctx, rain, tempC } = eventContext(d, forecast, profile, needsBand ? d.band : undefined);
        return { outfits: suggestOutfits(items, ctx, 0, 3), rain, tempC };
    }, [step, resultsStep, d, forecast, profile, items, needsBand]);

    const missing = missingBasics(items, profile.modest);
    const dateLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "ar" ? "ar" : "en-GB", { weekday: "short", day: "numeric", month: "short" });

    const savePlan = (chosen?: string[]) => {
        const id = newId();
        const { band: _band, ...rest } = d;
        void _band;
        saveEvents([...events, { ...rest, id, title: d.title || t(`event.${d.type}`), source: "manual", chosen }]);
        if (chosen && d.date === addDays(0)) markWorn(chosen);
        setSaved(id);
    };

    const titles = ["rec.q.type", "rec.q.when", "rec.q.where", "rec.q.dress", "rec.q.mood", needsBand ? "rec.q.temp" : "rec.results", "rec.results"];

    return (
        <Sheet open={open} onClose={close} title={t("rec.title")} closeLabel={t("common.close")}>
            {missing.length > 0 ? (
                <div className="space-y-4">
                    <p className="text-[#636E72]">{t("rec.needClothes")}</p>
                    <Link href="/wardrobe?add=1" onClick={close} className={buttonClass("accent", "w-full")}>{t("today.addClothes")}</Link>
                </div>
            ) : (
                <div className="space-y-5">
                    {step < resultsStep && (
                        <div className="flex gap-1.5" aria-hidden="true">
                            {Array.from({ length: resultsStep }).map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-[#FF7F50]" : "bg-[#1A2E4C]/10"}`} />)}
                        </div>
                    )}
                    <h3 className="text-xl font-bold">{t(titles[step])}</h3>

                    {step === 0 && (
                        <>
                            <div className="grid grid-cols-2 gap-2">
                                {EVENT_TYPES.map((type) => (
                                    <button key={type} type="button" onClick={() => next({ type, mood: EVENT_MOOD[type], setting: type === "sport" ? "outdoor" : "indoor" })}
                                        className={`flex items-center gap-2 min-h-14 px-4 rounded-2xl border text-start font-semibold transition-colors ${d.type === type && step > 0 ? "border-[#1A2E4C]" : "border-[#1A2E4C]/10 hover:border-[#1A2E4C]/40"} bg-white`}>
                                        <span className="text-xl" aria-hidden="true">{EMOJI[type]}</span>{t(`event.${type}`)}
                                    </button>
                                ))}
                            </div>
                            <label className="block text-sm font-semibold text-[#636E72]">{t("rec.nameIt")}
                                <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder={t("rec.namePlaceholder")}
                                    className="mt-1 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none text-[#1A2E4C] font-normal" />
                            </label>
                        </>
                    )}

                    {step === 1 && (
                        <div className="space-y-4">
                            <div className="flex flex-wrap gap-2">
                                {[0, 1, 2, 3, 4, 5, 6].map((n) => {
                                    const iso = addDays(n);
                                    return <Chip key={iso} selected={d.date === iso} onClick={() => setD({ ...d, date: iso })}>{n === 0 ? t("rec.today") : n === 1 ? t("rec.tomorrow") : dateLabel(iso)}</Chip>;
                                })}
                            </div>
                            <label className="block text-sm font-semibold text-[#636E72]">{t("rec.otherDate")}
                                <input type="date" value={d.date} min={addDays(0)} onChange={(e) => e.target.value && setD({ ...d, date: e.target.value })}
                                    className="mt-1 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] text-[#1A2E4C] font-normal" />
                            </label>
                            <div>
                                <p className="text-sm font-semibold text-[#636E72] mb-2">{t("rec.timeOfDay")}</p>
                                <div className="grid grid-cols-3 gap-2">
                                    {(["morning", "afternoon", "evening"] as TimeOfDay[]).map((tm) => <Chip key={tm} selected={d.time === tm} onClick={() => setD({ ...d, time: tm })}>{t(`time.${tm}`)}</Chip>)}
                                </div>
                            </div>
                            <Button className="w-full" onClick={() => setStep(2)}>{t("start.next")}</Button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="grid gap-2">
                            {(["indoor", "outdoor", "both"] as Setting[]).map((s) => (
                                <Chip key={s} selected={d.setting === s} onClick={() => next({ setting: s })} className="!rounded-2xl min-h-14 text-start">{t(`setting.${s}`)}</Chip>
                            ))}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="grid gap-2">
                            {([1, 2, 3] as Level[]).map((l) => <Chip key={l} selected={d.dressCode === l} onClick={() => next({ dressCode: l })} className="!rounded-2xl min-h-14">{t(`dress.${l}`)}</Chip>)}
                            <Chip selected={d.dressCode === null} onClick={() => next({ dressCode: null })} className="!rounded-2xl min-h-14">{t("dress.unsure")}</Chip>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="grid grid-cols-2 gap-2">
                            {MOODS.map((m: Mood) => (
                                <button key={m} type="button" onClick={() => next({ mood: m })}
                                    className={`min-h-20 p-3 rounded-2xl border bg-white text-start ${d.mood === m ? "border-[#FF7F50]" : "border-[#1A2E4C]/10"}`}>
                                    <span className="block font-semibold">{t(`mood.${m}`)}</span>
                                    <span className="block text-xs text-[#636E72] mt-0.5">{t(`mood.${m}.hint`)}</span>
                                    {d.mood === m && <span className="block text-xs font-semibold text-[#FF7F50] mt-1">{t("rec.suggested")}</span>}
                                </button>
                            ))}
                        </div>
                    )}

                    {step === 5 && needsBand && (
                        <div className="space-y-3">
                            <p className="text-sm text-[#636E72]">{profile.city ? t("rec.noForecast") : t("rec.noCity")}</p>
                            <div className="grid grid-cols-2 gap-2">
                                {(["cold", "cool", "mild", "hot"] as TempBand[]).map((b) => <Chip key={b} selected={d.band === b} onClick={() => next({ band: b })} className="!rounded-2xl min-h-14">{t(`band.${b}`)}</Chip>)}
                            </div>
                        </div>
                    )}

                    {step === resultsStep && (
                        <div className="space-y-4">
                            <p className="flex flex-wrap items-center gap-x-2 text-sm text-[#636E72]">
                                <span className="font-semibold text-[#1A2E4C]">{d.title || t(`event.${d.type}`)}</span>·
                                <span>{d.date === addDays(0) ? t("rec.today") : d.date === addDays(1) ? t("rec.tomorrow") : dateLabel(d.date)}, {t(`time.${d.time}`)}</span>
                                {tempC !== null && <span>· {tempC}°</span>}
                                {rain && <CloudRain className="w-4 h-4 text-blue-600" />}
                            </p>
                            {outfits.length === 0 ? (
                                <p className="text-[#636E72]">{t("rec.none")}</p>
                            ) : saved ? (
                                <div className="space-y-3 text-center py-4">
                                    <p className="text-lg font-bold text-emerald-700">{t("rec.saved")}</p>
                                    <div className="flex gap-3">
                                        <Link href="/plans" onClick={close} className={buttonClass("outline", "flex-1")}>{t("rec.seePlans")}</Link>
                                        <Button className="flex-1" onClick={() => { setStep(0); setD(fresh()); setSaved(null); }}>{t("rec.another")}</Button>
                                    </div>
                                </div>
                            ) : (
                                <OutfitOptions outfits={outfits} rain={rain} chooseLabel={t("rec.choose")} onChoose={(o) => savePlan(o.items.map((i) => i.id))} />
                            )}
                            {!saved && <button type="button" onClick={() => savePlan()} className="w-full text-sm font-semibold text-[#636E72] underline">{t("rec.saveWithout")}</button>}
                        </div>
                    )}

                    {step > 0 && !saved && (
                        <Button variant="ghost" onClick={() => setStep(step - 1)}><ChevronLeft className="w-4 h-4 rtl:rotate-180" />{step === resultsStep ? t("rec.change") : t("start.back")}</Button>
                    )}
                </div>
            )}
        </Sheet>
    );
}
