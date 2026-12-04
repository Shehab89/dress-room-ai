"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Camera, ChevronDown, CloudSun, Lock, Ruler, ShoppingBag, Sparkles, Wallet, Heart } from "lucide-react";
import { useStore } from "@/lib/store";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { WaitlistForm } from "@/components/waitlist-form";
import { SiteFooter } from "@/components/site-footer";
import { ItemVisual } from "@/components/item-visual";
import { buttonClass } from "@/components/ui-kit";
import type { Item } from "@/lib/wardrobe";

// Pieces shown in the phone mock-up on the landing page.
const HERO_OUTFIT: Pick<Item, "id" | "category" | "color" | "type">[] = [
    { id: "w1", category: "top", color: "white", type: "shirt" },
    { id: "w5", category: "bottom", color: "black", type: "trousers" },
    { id: "s2", category: "outer", color: "camel", type: "wool-coat" },
    { id: "w12", category: "shoes", color: "black", type: "ankle-boots" },
];

function PhoneMock() {
    const { t } = useStore();
    return (
        <div className="relative mx-auto w-[280px] sm:w-[300px] rounded-[2.5rem] border-[10px] border-[#1A2E4C] bg-[#F4F7F6] shadow-2xl p-4 space-y-3" aria-hidden="true">
            <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1"><CloudSun className="w-4 h-4 text-[#FF7F50]" /> 6° · Amsterdam</span>
                <span className="bg-white px-2 py-0.5 rounded-full">{t("occasion.work")}</span>
            </div>
            <div className="bg-white rounded-2xl p-3 space-y-2">
                <p className="text-sm font-bold flex items-center gap-1"><Sparkles className="w-4 h-4 text-[#FF7F50]" />{t("today.yourOutfit")}</p>
                <div className="grid grid-cols-2 gap-2">
                    {HERO_OUTFIT.map((a, i) => (
                        <ItemVisual key={i} item={a} compact className="aspect-square w-full rounded-xl" />
                    ))}
                </div>
                <div className="rounded-full bg-[#FF7F50] text-white text-xs font-semibold text-center py-2">{t("today.wearThis")}</div>
            </div>
            <div className="bg-white rounded-2xl p-3 flex gap-3 items-center">
                <ItemVisual item={{ id: "s1", category: "outer", color: "yellow" }} compact className="w-12 h-12 rounded-xl shrink-0" />
                <div className="text-xs leading-snug">
                    <p className="font-bold text-[#FF7F50]">{t("today.completeLook")}</p>
                    <p>{t("landing.mockPick")}</p>
                </div>
            </div>
        </div>
    );
}

export default function LandingPage() {
    const { t, profile } = useStore();
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const startHref = profile.onboarded ? "/today" : "/start";

    const steps = [
        { icon: Camera, title: "landing.step1", body: "landing.step1Body" },
        { icon: CloudSun, title: "landing.step2", body: "landing.step2Body" },
        { icon: ShoppingBag, title: "landing.step3", body: "landing.step3Body" },
    ];
    const diffs = [
        { icon: Heart, title: "landing.diff1", body: "landing.diff1Body" },
        { icon: Wallet, title: "landing.diff2", body: "landing.diff2Body" },
        { icon: Ruler, title: "landing.diff3", body: "landing.diff3Body" },
        { icon: Lock, title: "landing.diff4", body: "landing.diff4Body" },
    ];
    const faqs = [1, 2, 3, 4];

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] overflow-x-hidden">
            <nav className="sticky top-0 z-50 bg-white/85 backdrop-blur border-b border-[#1A2E4C]/5">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
                    <BrandLogo size="sm" />
                    <div className="flex items-center gap-2">
                        <LangToggle />
                        {!profile.onboarded && <Link href="/signin" className={buttonClass("ghost", "!min-h-10 text-sm")}>{t("auth.signIn")}</Link>}
                        <Link href={startHref} className={buttonClass("primary", "!min-h-10 text-sm hidden sm:inline-flex")}>{profile.onboarded ? t("landing.openApp") : t("landing.cta")}</Link>
                    </div>
                </div>
            </nav>

            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 grid lg:grid-cols-2 gap-12 items-center">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center lg:text-start">
                    <p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FF7F50]/10 text-[#d45a2f] text-xs font-bold mb-5">
                        <Sparkles className="w-3.5 h-3.5" /> {t("landing.badge")}
                    </p>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-5" style={{ fontFamily: "var(--font-heading)" }}>{t("landing.title")}</h1>
                    <p className="text-lg text-[#636E72] mb-8 max-w-xl mx-auto lg:mx-0">{t("landing.subtitle")}</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                        <Link href={startHref} className={buttonClass("accent", "text-lg !min-h-14 px-8 shadow-lg")}>
                            {profile.onboarded ? t("landing.openApp") : t("landing.cta")} <ArrowRight className="w-5 h-5 rtl:rotate-180" />
                        </Link>
                        <a href="#how" className={buttonClass("outline", "!min-h-14")}>{t("landing.how")}</a>
                    </div>
                    <p className="text-sm text-[#636E72] mt-4">{t("landing.noSignup")}</p>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }}>
                    <PhoneMock />
                </motion.div>
            </section>

            <section id="how" className="bg-white py-20 px-4 sm:px-6 scroll-mt-16">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12" style={{ fontFamily: "var(--font-heading)" }}>{t("landing.howTitle")}</h2>
                    <ol className="grid md:grid-cols-3 gap-6">
                        {steps.map(({ icon: Icon, title, body }, i) => (
                            <li key={title} className="bg-[#F4F7F6] rounded-3xl p-7">
                                <div className="flex items-center gap-3 mb-4">
                                    <span className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-sm"><Icon className="w-6 h-6 text-[#FF7F50]" /></span>
                                    <span className="text-sm font-bold text-[#636E72]">{i + 1}</span>
                                </div>
                                <h3 className="text-xl font-bold mb-2">{t(title)}</h3>
                                <p className="text-[#636E72]">{t(body)}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="py-20 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl font-bold text-center mb-12" style={{ fontFamily: "var(--font-heading)" }}>{t("landing.diffTitle")}</h2>
                    <div className="grid sm:grid-cols-2 gap-6">
                        {diffs.map(({ icon: Icon, title, body }) => (
                            <div key={title} className="bg-white rounded-3xl p-7 border border-[#1A2E4C]/5 flex gap-4">
                                <span className="w-12 h-12 shrink-0 rounded-2xl bg-[#1A2E4C] flex items-center justify-center"><Icon className="w-6 h-6 text-white" /></span>
                                <div>
                                    <h3 className="text-lg font-bold mb-1">{t(title)}</h3>
                                    <p className="text-[#636E72]">{t(body)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-white py-20 px-4 sm:px-6">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl font-bold text-center mb-10" style={{ fontFamily: "var(--font-heading)" }}>{t("landing.faq")}</h2>
                    <div className="space-y-3">
                        {faqs.map((n, i) => (
                            <div key={n} className="border border-[#1A2E4C]/10 rounded-2xl overflow-hidden">
                                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                    className="w-full flex justify-between items-center gap-4 p-5 text-start font-bold hover:bg-[#F4F7F6]">
                                    {t(`faq.q${n}`)}
                                    <ChevronDown className={`w-5 h-5 shrink-0 text-[#636E72] transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
                                </button>
                                <AnimatePresence initial={false}>
                                    {openFaq === i && (
                                        <motion.div key="a" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                                            <p className="px-5 pb-5 text-[#636E72]">{t(`faq.a${n}`)}</p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-[#1A2E4C] text-white py-16 px-4 sm:px-6 text-center space-y-4">
                <h2 className="text-2xl sm:text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("waitlist.title")}</h2>
                <p className="text-white/75 max-w-xl mx-auto">{t("waitlist.body")}</p>
                <WaitlistForm interest="waitlist" dark />
                <p className="text-sm"><Link href="/premium" className="underline text-[#FFB59A] font-semibold">{t("waitlist.premiumLink")}</Link></p>
            </section>

            <section className="py-20 px-4 sm:px-6 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ fontFamily: "var(--font-heading)" }}>{t("landing.finalTitle")}</h2>
                <p className="text-[#636E72] mb-8">{t("landing.finalBody")}</p>
                <Link href={startHref} className={buttonClass("accent", "text-lg !min-h-14 px-8")}>{t("landing.cta")} <ArrowRight className="w-5 h-5 rtl:rotate-180" /></Link>
            </section>

            <SiteFooter />
        </div>
    );
}
