"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sun, CalendarDays, Shirt, ShoppingBag, User } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LangToggle } from "./lang-toggle";
import { useStore } from "@/lib/store";
import { wakeEngine } from "@/lib/ai-engine";

const TABS = [
    { href: "/today", icon: Sun, key: "nav.today" },
    { href: "/plans", icon: CalendarDays, key: "nav.plans" },
    { href: "/wardrobe", icon: Shirt, key: "nav.wardrobe" },
    { href: "/shop", icon: ShoppingBag, key: "nav.shop" },
    { href: "/me", icon: User, key: "nav.me" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
    const { t, ready, saveError, profile, syncing } = useStore();
    const path = usePathname();
    const router = useRouter();

    // Wake the AI engine early so "See it on me" doesn't wait for it to start.
    useEffect(() => { wakeEngine(); }, [path]);
    // First visit (for example opened from the home-screen icon): set up first.
    useEffect(() => {
        if (ready && !syncing && !profile.onboarded) router.replace("/start");
    }, [ready, syncing, profile.onboarded, router]);

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] pb-24 md:pb-0">
            <header className="sticky top-0 z-40 bg-white/85 backdrop-blur border-b border-[#1A2E4C]/10">
                <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
                    <BrandLogo size="sm" href="/today" />
                    <nav className="hidden md:flex items-center gap-1" aria-label={t("nav.label")}>
                        {TABS.map(({ href, icon: Icon, key }) => {
                            const active = path.startsWith(href);
                            return (
                                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                                    className={`flex items-center gap-2 px-3 lg:px-4 py-2 rounded-full text-sm font-semibold transition-colors ${active ? "bg-[#1A2E4C] text-white" : "text-[#636E72] hover:bg-[#F4F7F6] hover:text-[#1A2E4C]"}`}>
                                    <Icon className="w-4 h-4" /> {t(key)}
                                </Link>
                            );
                        })}
                    </nav>
                    <LangToggle />
                </div>
            </header>

            {saveError && (
                <div role="alert" className="bg-amber-50 text-amber-900 text-sm text-center px-4 py-2 border-b border-amber-200">{t("common.saveError")}</div>
            )}

            <main className="max-w-5xl mx-auto px-4 py-6">
                {ready ? children : <div className="h-64 rounded-3xl bg-white/60 animate-pulse" />}
            </main>

            {/* Bottom tab bar on phones: thumb-reachable, always visible */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#1A2E4C]/10 pb-[env(safe-area-inset-bottom)]" aria-label={t("nav.label")}>
                <div className="grid grid-cols-5">
                    {TABS.map(({ href, icon: Icon, key }) => {
                        const active = path.startsWith(href);
                        return (
                            <Link key={href} href={href} aria-current={active ? "page" : undefined}
                                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? "text-[#FF7F50]" : "text-[#636E72]"}`}>
                                <Icon className="w-6 h-6" strokeWidth={active ? 2.4 : 1.8} />
                                {t(key)}
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
