"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Loader2, Star } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { Button, buttonClass } from "@/components/ui-kit";
import { accountsEnabled, sendFeedback, type FeedbackAnswers } from "@/lib/auth";
import { useStore } from "@/lib/store";

const STARS = ["overall", "tryon_quality", "tryon_speed", "face_match", "outfits", "store_tryon", "ease"] as const;
type StarKey = typeof STARS[number];

function deviceOf(): string {
    const ua = navigator.userAgent;
    if (/; wv\)/.test(ua) && /android/i.test(ua)) return "android-app";
    if (/android/i.test(ua)) return "android-web";
    if (/iphone|ipad|ipod/i.test(ua)) return (navigator as { standalone?: boolean }).standalone ? "ios-home" : "ios-web";
    return "desktop";
}

function Stars({ value, onChange, label, skip }: { value?: number; onChange: (v?: number) => void; label: string; skip?: string }) {
    return (
        <div className="flex items-center gap-1 flex-wrap" role="radiogroup" aria-label={label}>
            {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}/5`} onClick={() => onChange(n)}
                    className="p-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7F50]">
                    <Star className={`w-8 h-8 ${value && n <= value ? "fill-[#FF7F50] text-[#FF7F50]" : "text-[#1A2E4C]/25"}`} />
                </button>
            ))}
            {skip && <button type="button" onClick={() => onChange(undefined)} aria-pressed={value === 0}
                className={`ms-2 text-xs font-semibold px-3 py-1.5 rounded-full border ${value === 0 ? "bg-[#1A2E4C] text-white border-[#1A2E4C]" : "border-[#1A2E4C]/15 text-[#636E72]"}`}>{skip}</button>}
        </div>
    );
}

/** Short survey for testers: rate each part of the app, then a few open questions. */
export default function FeedbackPage() {
    const { t, lang } = useStore();
    const [a, setA] = useState<FeedbackAnswers>({});
    const [skipped, setSkipped] = useState<Set<StarKey>>(new Set());
    const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
    const set = (patch: FeedbackAnswers) => setA((x) => ({ ...x, ...patch }));
    const field = "w-full px-4 py-3 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none";

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!a.overall) { document.getElementById("q-overall")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        setState("busy");
        try { await sendFeedback(a, lang, deviceOf()); setState("done"); } catch { setState("error"); }
    };

    const shell = (body: React.ReactNode) => (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" href="/today" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-xl mx-auto w-full px-4 sm:px-6 py-8 space-y-5">{body}</main>
        </div>
    );

    if (!accountsEnabled) return shell(<p className="text-center text-[#636E72]">{t("fb.unavailable")}</p>);
    if (state === "done") return shell(
        <div className="bg-white rounded-3xl p-8 text-center space-y-4 border border-[#1A2E4C]/5">
            <span className="mx-auto w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center"><Check className="w-7 h-7" /></span>
            <h1 className="text-2xl font-bold">{t("fb.thanks")}</h1>
            <p className="text-[#636E72]">{t("fb.thanksBody")}</p>
            <Link href="/today" className={buttonClass("primary", "w-full")}>{t("fb.back")}</Link>
        </div>,
    );

    return shell(
        <form onSubmit={submit} className="space-y-5">
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("fb.title")}</h1>
                <p className="text-[#636E72]">{t("fb.lead")}</p>
            </div>

            <section className="bg-white rounded-3xl p-5 space-y-5 border border-[#1A2E4C]/5">
                {STARS.map((k) => (
                    <div key={k} id={`q-${k}`} className="space-y-1">
                        <p className="font-semibold">{t(`fb.q.${k}`)}{k === "overall" && <span className="text-[#FF7F50]"> *</span>}</p>
                        {k !== "overall" && <p className="text-xs text-[#636E72]">{t(`fb.h.${k}`)}</p>}
                        <Stars label={t(`fb.q.${k}`)} skip={k === "overall" ? undefined : t("fb.notTried")}
                            value={skipped.has(k) ? 0 : a[k]}
                            onChange={(v) => {
                                setSkipped((s) => { const n = new Set(s); if (v === undefined && k !== "overall") n.add(k); else n.delete(k); return n; });
                                set({ [k]: v } as FeedbackAnswers);
                            }} />
                    </div>
                ))}
            </section>

            <section className="bg-white rounded-3xl p-5 space-y-5 border border-[#1A2E4C]/5">
                <div className="space-y-2">
                    <p className="font-semibold">{t("fb.q.nps")}</p>
                    <div className="grid grid-cols-11 gap-1" role="radiogroup" aria-label={t("fb.q.nps")} dir="ltr">
                        {Array.from({ length: 11 }, (_, n) => (
                            <button key={n} type="button" role="radio" aria-checked={a.nps === n} onClick={() => set({ nps: n })}
                                className={`min-h-11 rounded-lg text-sm font-bold border ${a.nps === n ? "bg-[#1A2E4C] text-white border-[#1A2E4C]" : "border-[#1A2E4C]/15"}`}>{n}</button>
                        ))}
                    </div>
                    <div className="flex justify-between text-xs text-[#636E72]" dir="ltr"><span>{t("fb.npsLow")}</span><span>{t("fb.npsHigh")}</span></div>
                </div>
                <div className="space-y-2">
                    <p className="font-semibold">{t("fb.q.pay")}</p>
                    <div className="grid grid-cols-3 gap-2">
                        {(["yes", "maybe", "no"] as const).map((v) => (
                            <Button key={v} type="button" variant={a.would_pay === v ? "primary" : "outline"} onClick={() => set({ would_pay: v })}>{t(`fb.pay.${v}`)}</Button>
                        ))}
                    </div>
                    {a.would_pay && a.would_pay !== "no" && (
                        <label className="block pt-1">
                            <span className="text-sm font-semibold">{t("fb.q.price")}</span>
                            <input value={a.price ?? ""} maxLength={40} onChange={(e) => set({ price: e.target.value })} placeholder={t("fb.pricePh")} className={`mt-1 min-h-12 ${field}`} />
                        </label>
                    )}
                </div>
            </section>

            <section className="bg-white rounded-3xl p-5 space-y-4 border border-[#1A2E4C]/5">
                {(["best", "improve"] as const).map((k) => (
                    <label key={k} className="block">
                        <span className="font-semibold">{t(`fb.q.${k}`)}</span>
                        <textarea rows={3} maxLength={2000} value={a[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} className={`mt-2 ${field}`} />
                    </label>
                ))}
                <label className="block">
                    <span className="font-semibold">{t("fb.q.contact")}</span>
                    <span className="block text-xs text-[#636E72]">{t("fb.contactHint")}</span>
                    <input value={a.contact ?? ""} maxLength={200} onChange={(e) => set({ contact: e.target.value })} dir="ltr" className={`mt-2 min-h-12 ${field}`} />
                </label>
            </section>

            {!a.overall && <p className="text-sm text-center text-[#636E72]">{t("fb.needOverall")}</p>}
            {state === "error" && <p role="alert" className="text-sm text-center text-red-500">{t("auth.err.generic")}</p>}
            <Button type="submit" variant="accent" className="w-full" disabled={state === "busy" || !a.overall}>
                {state === "busy" ? <Loader2 className="w-5 h-5 animate-spin" /> : t("fb.send")}
            </Button>
        </form>,
    );
}
