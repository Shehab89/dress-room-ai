"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { accountsEnabled, useAccount } from "@/lib/auth";
import { BudgetSlider, CitySearch, RegionPicker, StylePrefs } from "@/components/prefs";
import { Button } from "@/components/ui-kit";

// Three short, skippable steps. Everything can be changed later under "Me".
export default function StartPage() {
    const { t, ready, profile, updateProfile, items } = useStore();
    const account = useAccount();
    const router = useRouter();
    const [step, setStep] = useState(0);

    const finish = () => {
        updateProfile({ onboarded: true });
        router.push(items.length ? "/today" : "/wardrobe?add=1");
    };

    const titles = ["start.step1", "start.step2", "start.step3"];

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="max-w-xl w-full mx-auto px-4 h-16 flex items-center justify-between">
                <BrandLogo size="sm" />
                <div className="flex items-center gap-1">
                    {accountsEnabled && account === null && <Link href="/signin" className="text-sm font-semibold px-3 py-2 rounded-full hover:bg-[#1A2E4C]/5">{t("auth.signIn")}</Link>}
                    <LangToggle />
                </div>
            </header>
            <main className="flex-1 max-w-xl w-full mx-auto px-4 pb-10">
                <div className="flex gap-2 my-4" aria-hidden="true">
                    {[0, 1, 2].map((i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#FF7F50]" : "bg-[#1A2E4C]/10"}`} />)}
                </div>
                <p className="text-sm font-semibold text-[#636E72]">{t("start.progress", { i: step + 1, n: 3 })}</p>
                <h1 className="text-2xl sm:text-3xl font-bold mt-1 mb-6">{t(titles[step])}</h1>

                {ready && (
                    <AnimatePresence mode="wait">
                        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="space-y-5">
                            {step === 0 && (
                                <>
                                    <label className="block">
                                        <span className="font-semibold">{t("start.name")}</span>
                                        <input autoFocus value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder={t("start.namePlaceholder")} autoComplete="given-name"
                                            className="mt-2 w-full min-h-14 px-4 text-lg rounded-2xl bg-white border border-[#1A2E4C]/10 focus:border-[#1A2E4C]/40 outline-none" />
                                    </label>
                                    <ul className="space-y-3 text-[#636E72]">
                                        <li>👕 {t("start.promise1")}</li>
                                        <li>☀️ {t("start.promise2")}</li>
                                        <li>🛍️ {t("start.promise3")}</li>
                                    </ul>
                                </>
                            )}
                            {step === 1 && <StylePrefs />}
                            {step === 2 && (
                                <>
                                    <div>
                                        <p className="font-semibold mb-1">{t("prefs.city")}</p>
                                        <p className="text-sm text-[#636E72] mb-3">{t("prefs.cityHint")}</p>
                                        <CitySearch />
                                    </div>
                                    <RegionPicker />
                                    <BudgetSlider />
                                </>
                            )}
                        </motion.div>
                    </AnimatePresence>
                )}

                <div className="mt-8 space-y-3">
                    {step < 2 ? (
                        <Button className="w-full" onClick={() => setStep(step + 1)}>{t("start.next")}</Button>
                    ) : (
                        <>
                            <Button variant="accent" className="w-full" onClick={finish}>{t("start.addMine")}</Button>
                        </>
                    )}
                    <div className="flex justify-between">
                        {step > 0 ? (
                            <Button variant="ghost" onClick={() => setStep(step - 1)}><ChevronLeft className="w-4 h-4 rtl:rotate-180" />{t("start.back")}</Button>
                        ) : <span />}
                        {step < 2 && <Button variant="ghost" onClick={() => setStep(2)}>{t("start.skip")}</Button>}
                    </div>
                </div>
            </main>
        </div>
    );
}
