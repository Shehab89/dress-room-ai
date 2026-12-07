"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Download, Loader2, Star } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { buttonClass } from "@/components/ui-kit";
import { loadFeedback, useAccount, type FeedbackRow } from "@/lib/auth";
import { useStore } from "@/lib/store";

const STARS = ["overall", "tryon_quality", "tryon_speed", "face_match", "outfits", "store_tryon", "ease"] as const;
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

function toCsv(rows: FeedbackRow[]): string {
    const cols = ["created_at", "lang", "device", ...STARS, "nps", "would_pay", "price", "best", "improve", "contact"] as const;
    const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    return "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c as keyof FeedbackRow])).join(","))].join("\n");
}

/** Survey results, for the Dress Room team only (admins table in the database). */
export default function FeedbackResults() {
    const { t, lang } = useStore();
    const account = useAccount();
    const [rows, setRows] = useState<FeedbackRow[] | null | undefined>(undefined);
    const [err, setErr] = useState(false);
    useEffect(() => {
        if (!account) return;
        loadFeedback().then(setRows, () => setErr(true));
    }, [account]);

    const download = () => {
        const url = URL.createObjectURL(new Blob([toCsv(rows ?? [])], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a"); a.href = url; a.download = "dress-room-survey.csv"; a.click();
        URL.revokeObjectURL(url);
    };

    let body: React.ReactNode;
    if (account === undefined || (account && rows === undefined && !err)) body = <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#636E72]" /></div>;
    else if (!account) body = <div className="text-center space-y-4"><p>{t("fbr.signIn")}</p><Link href="/signin" className={buttonClass("primary")}>{t("auth.signIn")}</Link></div>;
    else if (err) body = <p role="alert" className="text-center text-red-500">{t("auth.err.generic")}</p>;
    else if (rows === null) body = <p className="text-center text-[#636E72]">{t("fbr.notAdmin")}</p>;
    else {
        const r = rows!;
        const nps = r.map((x) => x.nps).filter((x): x is number => typeof x === "number");
        const npsScore = nps.length ? Math.round(((nps.filter((x) => x >= 9).length - nps.filter((x) => x <= 6).length) / nps.length) * 100) : null;
        const pay = (v: string) => r.filter((x) => x.would_pay === v).length;
        const date = (s: string) => new Date(s).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB", { day: "numeric", month: "short" });
        body = (
            <>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-lg font-bold">{t("fbr.count", { n: r.length })}</p>
                    {r.length > 0 && <button type="button" onClick={download} className={buttonClass("outline")}><Download className="w-4 h-4" />{t("fbr.csv")}</button>}
                </div>
                <section className="bg-white rounded-3xl p-5 space-y-3 border border-[#1A2E4C]/5">
                    {STARS.map((k) => {
                        const xs = r.map((x) => x[k]).filter((x): x is number => typeof x === "number" && x > 0);
                        const m = avg(xs);
                        return (
                            <div key={k} className="space-y-1">
                                <div className="flex justify-between gap-3 text-sm"><span className="font-semibold">{t(`fb.q.${k}`)}</span>
                                    <span className="shrink-0 flex items-center gap-1 font-bold">{xs.length ? m.toFixed(1) : "–"}<Star className="w-4 h-4 fill-[#FF7F50] text-[#FF7F50]" /><span className="font-normal text-[#636E72]">({xs.length})</span></span></div>
                                <div className="h-2 rounded-full bg-[#F4F7F6] overflow-hidden"><div className="h-full bg-[#FF7F50]" style={{ width: `${(m / 5) * 100}%` }} /></div>
                            </div>
                        );
                    })}
                </section>
                <section className="grid grid-cols-2 gap-3">
                    <div className="bg-white rounded-3xl p-5 border border-[#1A2E4C]/5">
                        <p className="text-sm text-[#636E72]">{t("fbr.nps")}</p>
                        <p className="text-3xl font-bold" dir="ltr">{npsScore ?? "–"}</p>
                        <p className="text-xs text-[#636E72]">{t("fbr.npsHint", { n: nps.length })}</p>
                    </div>
                    <div className="bg-white rounded-3xl p-5 border border-[#1A2E4C]/5 text-sm space-y-1">
                        <p className="text-[#636E72]">{t("fb.q.pay")}</p>
                        {(["yes", "maybe", "no"] as const).map((v) => <p key={v} className="flex justify-between"><span>{t(`fb.pay.${v}`)}</span><b>{pay(v)}</b></p>)}
                    </div>
                </section>
                <section className="space-y-3">
                    <h2 className="text-lg font-bold">{t("fbr.answers")}</h2>
                    {r.map((x) => (
                        <article key={x.id} className="bg-white rounded-2xl p-4 border border-[#1A2E4C]/5 text-sm space-y-1">
                            <p className="flex justify-between text-xs text-[#636E72]"><span>{date(x.created_at)} · {x.device ?? ""}</span><span className="font-bold text-[#1A2E4C]">{x.overall ?? "–"}★{x.nps != null ? ` · ${x.nps}/10` : ""}</span></p>
                            {x.best && <p><b>{t("fbr.best")}</b> {x.best}</p>}
                            {x.improve && <p><b>{t("fbr.improve")}</b> {x.improve}</p>}
                            {x.price && <p><b>{t("fbr.price")}</b> {x.price}</p>}
                            {x.contact && <p dir="auto"><b>{t("fbr.contact")}</b> {x.contact}</p>}
                        </article>
                    ))}
                </section>
            </>
        );
    }

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" href="/today" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-2xl mx-auto w-full px-4 sm:px-6 py-8 space-y-5">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("fbr.title")}</h1>
                {body}
            </main>
        </div>
    );
}
