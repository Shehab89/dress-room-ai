"use client";

import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { SiteFooter } from "@/components/site-footer";
import { useStore } from "@/lib/store";

// Plain-language summary of how the app currently handles data.
// Have this reviewed before launch and keep it in step with the code.
export default function PrivacyPage() {
    const { t } = useStore();
    const sections = [1, 2, 3, 4, 5];
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("privacy.title")}</h1>
                {sections.map((n) => (
                    <section key={n} className="space-y-2">
                        <h2 className="text-xl font-bold">{t(`privacy.h${n}`)}</h2>
                        <p className="text-[#636E72]">{t(`privacy.p${n}`)}</p>
                    </section>
                ))}
            </main>
            <SiteFooter />
        </div>
    );
}
