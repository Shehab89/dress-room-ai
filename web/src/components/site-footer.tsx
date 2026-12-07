"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

export function SiteFooter() {
    const { t } = useStore();
    return (
        <footer className="border-t border-[#1A2E4C]/10 bg-white">
            <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#636E72]">
                <p>© {new Date().getFullYear()} Dress Room AI · <Link href="/about" className="hover:text-[#1A2E4C]">{t("about.builtBy")}</Link></p>
                <nav className="flex gap-6">
                    <Link href="/about" className="hover:text-[#1A2E4C]">{t("footer.about")}</Link>
                    <Link href="/privacy" className="hover:text-[#1A2E4C]">{t("footer.privacy")}</Link>
                    <Link href="/start" className="hover:text-[#1A2E4C]">{t("footer.start")}</Link>
                    <Link href="/install" className="hover:text-[#1A2E4C]">{t("install.android")} · {t("install.ios")}</Link>
                </nav>
            </div>
        </footer>
    );
}
