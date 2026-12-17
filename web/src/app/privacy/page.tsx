"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { SiteFooter } from "@/components/site-footer";
import { accountsEnabled, leaveWaitlist } from "@/lib/auth";
import { useStore } from "@/lib/store";

// Privacy policy (GDPR + Saudi PDPL). Keep it in step with the code, and have
// it reviewed by a lawyer before the public launch.
// Contact address: set NEXT_PUBLIC_PRIVACY_EMAIL on the static site.
const CONTACT = process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "[contact email to be added]";

export default function PrivacyPage() {
    const { t } = useStore();
    const sections = [1, 2, 3, 4, 5, 6, 7, 8];
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("privacy.title")}</h1>
                    <p className="text-sm text-[#636E72]">{t("privacy.updated")}</p>
                </div>
                {sections.map((n) => (
                    <section key={n} className="space-y-2">
                        <h2 className="text-xl font-bold">{t(`privacy.h${n}`)}</h2>
                        <p className="text-[#636E72] leading-relaxed">{t(`privacy.p${n}`, { email: CONTACT })}</p>
                    </section>
                ))}
                {accountsEnabled && <LeaveWaitlist />}
            </main>
            <SiteFooter />
        </div>
    );
}

function LeaveWaitlist() {
    const { t } = useStore();
    const [email, setEmail] = useState("");
    const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setState("busy");
        try { await leaveWaitlist(email); setState("done"); } catch { setState("error"); }
    };
    return (
        <section id="unsubscribe" className="space-y-3 scroll-mt-6 rounded-2xl bg-white p-5 border border-[#1A2E4C]/10">
            <h2 className="text-xl font-bold">{t("privacy.unsubTitle")}</h2>
            <p className="text-[#636E72]">{t("privacy.unsubBody")}</p>
            {state === "done" ? (
                <p role="status" className="flex items-center gap-2 font-semibold text-emerald-700"><Check className="w-5 h-5" />{t("privacy.unsubDone")}</p>
            ) : (
                <form onSubmit={submit} className="flex gap-2">
                    <label htmlFor="unsub-email" className="sr-only">{t("auth.email")}</label>
                    <input id="unsub-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("waitlist.placeholder")} autoComplete="email" dir="ltr"
                        className="flex-1 min-w-0 min-h-12 px-4 rounded-full bg-white border border-[#1A2E4C]/15 outline-none focus:border-[#FF7F50]" />
                    <button type="submit" disabled={state === "busy"} className="shrink-0 min-h-12 px-5 rounded-full bg-[#1A2E4C] text-white font-bold disabled:opacity-60">
                        {state === "busy" ? <Loader2 className="w-5 h-5 animate-spin" /> : t("privacy.unsubCta")}
                    </button>
                </form>
            )}
            {state === "error" && <p role="alert" className="text-sm text-red-500">{t("auth.err.generic")}</p>}
        </section>
    );
}
