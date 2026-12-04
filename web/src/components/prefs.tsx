"use client";

import { useState } from "react";
import { Loader2, MapPin, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { findCity, type Place } from "@/lib/weather";
import type { HeadwearPref, StyleVibe, Wear } from "@/lib/wardrobe";
import { REGIONS } from "@/lib/regions";
import { Chip, Toggle } from "./ui-kit";

const VIBES: StyleVibe[] = ["minimal", "classic", "street", "elegant", "sporty"];
const WEAR: Wear[] = ["women", "men", "all"];
const HEADWEAR: HeadwearPref[] = ["cold", "always", "never"];

export function StylePrefs() {
    const { t, profile, updateProfile } = useStore();
    const toggleVibe = (v: StyleVibe) =>
        updateProfile({ vibes: profile.vibes.includes(v) ? profile.vibes.filter((x) => x !== v) : [...profile.vibes, v] });
    return (
        <div className="space-y-5">
            <fieldset>
                <legend className="text-sm font-semibold text-[#636E72] mb-2">{t("prefs.wear")}</legend>
                <div className="flex flex-wrap gap-2">
                    {WEAR.map((w) => <Chip key={w} selected={profile.wear === w} onClick={() => updateProfile({ wear: w })}>{t(`wear.${w}`)}</Chip>)}
                </div>
            </fieldset>
            <fieldset>
                <legend className="text-sm font-semibold text-[#636E72] mb-2">{t("prefs.vibes")}</legend>
                <div className="flex flex-wrap gap-2">
                    {VIBES.map((v) => <Chip key={v} selected={profile.vibes.includes(v)} onClick={() => toggleVibe(v)}>{t(`vibe.${v}`)}</Chip>)}
                </div>
            </fieldset>
            <fieldset>
                <legend className="text-sm font-semibold text-[#636E72] mb-2">{t("prefs.headwear")}</legend>
                <div className="flex flex-wrap gap-2">
                    {HEADWEAR.map((h) => <Chip key={h} selected={profile.headwear === h} onClick={() => updateProfile({ headwear: h })}>{t(`headwear.${h}`)}</Chip>)}
                </div>
                <p className="text-sm text-[#636E72] mt-2">{t("prefs.headwearHint")}</p>
            </fieldset>
            <Toggle checked={profile.modest} onChange={(modest) => updateProfile({ modest })} label={t("prefs.modest")} hint={t("prefs.modestHint")} />
            <Toggle checked={!!profile.traditional} onChange={(traditional) => updateProfile({ traditional })} label={t(`prefs.traditional.${profile.wear}`)} hint={t("prefs.traditionalHint")} />
        </div>
    );
}

export function CitySearch() {
    const { t, lang, profile, updateProfile } = useStore();
    const [q, setQ] = useState("");
    const [results, setResults] = useState<Place[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    const search = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!q.trim()) return;
        setLoading(true); setError(false);
        try { setResults(await findCity(q, lang)); } catch { setError(true); setResults(null); }
        setLoading(false);
    };

    return (
        <div className="space-y-2">
            {profile.city && (
                <p className="flex items-center gap-2 text-sm font-semibold"><MapPin className="w-4 h-4 text-[#FF7F50]" /> {profile.city.name}</p>
            )}
            <form onSubmit={search} className="flex gap-2">
                <label htmlFor="city" className="sr-only">{t("prefs.city")}</label>
                <input id="city" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("prefs.cityPlaceholder")} autoComplete="address-level2"
                    className="flex-1 min-w-0 min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                <button type="submit" aria-label={t("prefs.citySearch")} className="w-12 h-12 shrink-0 rounded-xl bg-[#1A2E4C] text-white flex items-center justify-center">
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                </button>
            </form>
            {error && <p role="alert" className="text-sm text-red-600">{t("prefs.cityError")}</p>}
            {results && results.length === 0 && <p className="text-sm text-[#636E72]">{t("prefs.cityNone")}</p>}
            {results && results.length > 0 && (
                <ul className="rounded-xl border border-[#1A2E4C]/10 divide-y divide-[#1A2E4C]/5 bg-white">
                    {results.map((r) => (
                        <li key={`${r.lat},${r.lon}`}>
                            <button type="button" onClick={() => { updateProfile({ city: r }); setResults(null); setQ(""); }}
                                className="w-full text-start px-4 py-3 hover:bg-[#F4F7F6] text-sm">{r.name}</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/** Which country they shop in: sets the currency and the stores "Find in stores" opens. */
export function RegionPicker() {
    const { t, profile, region, updateProfile } = useStore();
    return (
        <fieldset>
            <legend className="font-semibold mb-1">{t("prefs.region")}</legend>
            <p className="text-sm text-[#636E72] mb-2">{t("prefs.regionHint")}</p>
            <div className="flex flex-wrap gap-2">
                {REGIONS.map((r) => <Chip key={r} selected={region === r} onClick={() => updateProfile({ region: r })}>{t(`region.${r}`)}</Chip>)}
            </div>
            {!profile.region && <p className="text-xs text-[#636E72] mt-2">{t("prefs.regionGuessed")}</p>}
        </fieldset>
    );
}

export function BudgetSlider() {
    const { t, profile, updateProfile, money } = useStore();
    return (
        <div>
            <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="budget" className="font-semibold">{t("prefs.budget")}</label>
                <span className="text-xl font-bold text-[#FF7F50]">{money(profile.budget)}</span>
            </div>
            <input id="budget" type="range" min={10} max={400} step={5} value={profile.budget}
                onChange={(e) => updateProfile({ budget: Number(e.target.value) })} className="w-full accent-[#FF7F50] h-8" />
            <p className="text-sm text-[#636E72]">{t("prefs.budgetHint")}</p>
        </div>
    );
}
