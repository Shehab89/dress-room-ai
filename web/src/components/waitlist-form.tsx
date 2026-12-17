"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { accountsEnabled, AuthError, joinWaitlist } from "@/lib/auth";

/** Email sign-up for the launch (or for Premium), stored in the app's database. */
export function WaitlistForm({ interest, dark = false }: { interest: "waitlist" | "premium"; dark?: boolean }) {
    const { t, lang, region } = useStore();
    const [email, setEmail] = useState("");
    const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
    const [err, setErr] = useState("");
    if (!accountsEnabled) return null;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setState("busy");
        try {
            await joinWaitlist(email, interest, region, lang);
            setState("done");
        } catch (x) {
            setErr(t(`auth.err.${x instanceof AuthError ? x.code : "generic"}`));
            setState("error");
        }
    };

    if (state === "done") {
        return <p role="status" className={`flex items-center justify-center gap-2 font-semibold ${dark ? "text-emerald-300" : "text-emerald-700"}`}><Check className="w-5 h-5" />{t(`waitlist.done.${interest}`)}</p>;
    }
    return (
        <form onSubmit={submit} className="space-y-2">
            <div className="flex gap-2 max-w-md mx-auto">
                <label htmlFor={`wl-${interest}`} className="sr-only">{t("auth.email")}</label>
                <input id={`wl-${interest}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("waitlist.placeholder")} autoComplete="email" dir="ltr"
                    className="flex-1 min-w-0 min-h-12 px-4 rounded-full bg-white border border-[#1A2E4C]/15 text-[#1A2E4C] outline-none focus:border-[#FF7F50]" />
                <button type="submit" disabled={state === "busy"} className="shrink-0 min-h-12 px-5 rounded-full bg-[#FF7F50] text-white font-bold disabled:opacity-60">
                    {state === "busy" ? <Loader2 className="w-5 h-5 animate-spin" /> : t(`waitlist.cta.${interest}`)}
                </button>
            </div>
            {state === "error" && <p role="alert" className="text-sm text-red-500 text-center">{err}</p>}
            <p className={`text-xs text-center max-w-md mx-auto ${dark ? "text-white/60" : "text-[#636E72]"}`}>
                {t("waitlist.note")} <Link href="/privacy#unsubscribe" className="underline">{t("waitlist.leave")}</Link>
            </p>
        </form>
    );
}
