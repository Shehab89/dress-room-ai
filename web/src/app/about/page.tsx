"use client";

import Link from "next/link";
import { CloudSun, Lock, Shirt, ShoppingBag, Sparkles, Users } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { SiteFooter } from "@/components/site-footer";
import { buttonClass } from "@/components/ui-kit";
import { useStore } from "@/lib/store";

const FEATURES = [
    { icon: Shirt, key: "wardrobe" },
    { icon: CloudSun, key: "daily" },
    { icon: Sparkles, key: "tryon" },
    { icon: ShoppingBag, key: "shop" },
    { icon: Users, key: "share" },
    { icon: Lock, key: "private" },
];

export default function AboutPage() {
    const { t, profile } = useStore();
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" /><LangToggle /></div>
            </header>
            <main className="flex-grow">
                <section className="bg-white">
                    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center">
                        <p className="text-sm font-semibold tracking-widest uppercase text-[#FF7F50]">{t("about.kicker")}</p>
                        <h1 className="text-3xl sm:text-5xl font-bold mt-3" style={{ fontFamily: "var(--font-heading)" }}>{t("about.title")}</h1>
                        <p className="text-lg text-[#636E72] mt-5 leading-relaxed">{t("about.lead")}</p>
                    </div>
                </section>

                <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
                    <h2 className="text-2xl font-bold text-center" style={{ fontFamily: "var(--font-heading)" }}>{t("about.whatTitle")}</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
                        {FEATURES.map(({ icon: Icon, key }) => (
                            <div key={key} className="bg-white rounded-3xl p-6 border border-[#1A2E4C]/5 shadow-sm">
                                <span className="w-11 h-11 rounded-2xl bg-[#FF7F50]/10 text-[#FF7F50] flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                                <h3 className="font-bold mt-4">{t(`about.f.${key}`)}</h3>
                                <p className="text-sm text-[#636E72] mt-1 leading-relaxed">{t(`about.f.${key}Body`)}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-14">
                    <div className="rounded-3xl bg-[#1A2E4C] text-white p-8 sm:p-10 text-center">
                        <p className="text-sm font-semibold tracking-widest uppercase text-[#A29BFE]">{t("about.byKicker")}</p>
                        <p className="text-3xl font-bold mt-2" style={{ fontFamily: "var(--font-montserrat)" }}>EinData</p>
                        <p className="text-white/80 mt-4 leading-relaxed">{t("about.byBody")}</p>
                    </div>
                </section>

                <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 text-center">
                    <Link href={profile.onboarded ? "/today" : "/signup"} className={buttonClass("accent", "text-lg !min-h-14 px-8")}>
                        {profile.onboarded ? t("landing.openApp") : t("auth.create")}
                    </Link>
                    <p className="text-xs text-[#636E72] mt-6">{t("about.version", { v: "1.0" })}</p>
                </section>
            </main>
            <SiteFooter />
        </div>
    );
}
