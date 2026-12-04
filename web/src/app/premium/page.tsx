"use client";

import Link from "next/link";
import { Check, Crown } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { SiteFooter } from "@/components/site-footer";
import { WaitlistForm } from "@/components/waitlist-form";
import { buttonClass } from "@/components/ui-kit";
import { useStore } from "@/lib/store";

// Premium is planned, not on sale yet: this page explains it and collects interest.
const FREE = ["wardrobe", "daily", "plans", "shop", "share", "cutout"];
const PREMIUM = ["tryon", "mannequin", "occasions", "adphotos", "report", "early"];
// Monthly price per region, from the business plan (3.99 € a month).
const PRICE_EUR = 3.99;

export default function PremiumPage() {
    const { t, profile, money } = useStore();
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-10">
                <div className="text-center space-y-3">
                    <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-widest uppercase text-[#FF7F50]"><Crown className="w-4 h-4" />{t("premium.kicker")}</p>
                    <h1 className="text-3xl sm:text-5xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("premium.title")}</h1>
                    <p className="text-lg text-[#636E72] max-w-2xl mx-auto">{t("premium.lead")}</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="bg-white rounded-3xl p-6 border border-[#1A2E4C]/5 space-y-4">
                        <h2 className="text-xl font-bold">{t("premium.free")}</h2>
                        <p className="text-3xl font-bold">{money(0)}</p>
                        <ul className="space-y-2 text-sm">{FREE.map((f) => <li key={f} className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{t(`premium.f.${f}`)}</li>)}</ul>
                    </div>
                    <div className="rounded-3xl p-6 bg-[#1A2E4C] text-white space-y-4 ring-4 ring-[#FF7F50]/40">
                        <h2 className="text-xl font-bold flex items-center gap-2"><Crown className="w-5 h-5 text-[#FFB59A]" />{t("premium.premium")}</h2>
                        <p className="text-3xl font-bold">{money(PRICE_EUR)}<span className="text-base font-normal text-white/70"> {t("premium.perMonth")}</span></p>
                        <ul className="space-y-2 text-sm">{PREMIUM.map((f) => <li key={f} className="flex gap-2"><Check className="w-4 h-4 text-[#FFB59A] shrink-0 mt-0.5" />{t(`premium.p.${f}`)}</li>)}</ul>
                        <p className="text-xs text-white/70">{t("premium.soon")}</p>
                    </div>
                </div>
                <div className="bg-white rounded-3xl p-6 text-center space-y-4 border border-[#1A2E4C]/5">
                    <h2 className="text-xl font-bold">{t("premium.notify")}</h2>
                    <WaitlistForm interest="premium" />
                </div>
                <p className="text-center"><Link href={profile.onboarded ? "/today" : "/start"} className={buttonClass("outline")}>{t("premium.back")}</Link></p>
            </main>
            <SiteFooter />
        </div>
    );
}
