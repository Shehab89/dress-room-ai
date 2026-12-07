"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Apple, Download, Share2, Smartphone } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { LangToggle } from "@/components/lang-toggle";
import { SiteFooter } from "@/components/site-footer";
import { buttonClass } from "@/components/ui-kit";
import { useStore } from "@/lib/store";

type Device = "android" | "ios" | "other";

/** One link to send testers: the Android app download, and "Add to Home Screen" steps for iPhone. */
export default function InstallPage() {
    const { t } = useStore();
    const [device, setDevice] = useState<Device>("other");
    useEffect(() => {
        const ua = navigator.userAgent;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the device is only known in the browser
        setDevice(/android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : "other");
    }, []);
    const shareLink = async () => {
        const url = `${window.location.origin}/install`;
        const text = t("install.shareText", { url });
        if (navigator.share) { try { await navigator.share({ text, url }); return; } catch { /* closed */ } }
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    };
    const android = (
        <section className="bg-white rounded-3xl p-6 space-y-4 border border-[#1A2E4C]/5">
            <h2 className="text-xl font-bold flex items-center gap-2"><Smartphone className="w-5 h-5 text-[#FF7F50]" />{t("install.android")}</h2>
            <a href="/dress-room.apk" download className={buttonClass("accent", "w-full")}><Download className="w-5 h-5" />{t("install.download")}</a>
            <ol className="list-decimal ps-5 space-y-1 text-sm text-[#636E72]">
                <li>{t("install.a1")}</li><li>{t("install.a2")}</li><li>{t("install.a3")}</li>
            </ol>
        </section>
    );
    const ios = (
        <section className="bg-white rounded-3xl p-6 space-y-4 border border-[#1A2E4C]/5">
            <h2 className="text-xl font-bold flex items-center gap-2"><Apple className="w-5 h-5 text-[#FF7F50]" />{t("install.ios")}</h2>
            <ol className="list-decimal ps-5 space-y-1 text-sm text-[#636E72]">
                <li>{t("install.i1")}</li><li>{t("install.i2")}</li><li>{t("install.i3")}</li><li>{t("install.i4")}</li>
            </ol>
        </section>
    );
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between"><BrandLogo size="sm" /><LangToggle /></div>
            </header>
            <main className="flex-grow max-w-xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
                <div className="text-center space-y-2">
                    <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{t("install.title")}</h1>
                    <p className="text-[#636E72]">{t("install.lead")}</p>
                </div>
                {device === "ios" ? <>{ios}{android}</> : <>{android}{ios}</>}
                <section className="bg-white rounded-3xl p-6 space-y-3 border border-[#1A2E4C]/5">
                    <h2 className="text-xl font-bold">{t("install.accountTitle")}</h2>
                    <p className="text-sm text-[#636E72]">{t("install.accountBody")}</p>
                    <Link href="/signup" className={buttonClass("primary", "w-full")}>{t("auth.create")}</Link>
                </section>
                <button type="button" onClick={shareLink} className={buttonClass("outline", "w-full")}><Share2 className="w-4 h-4" />{t("install.share")}</button>
                <Link href="/feedback" className={buttonClass("ghost", "w-full")}>{t("fb.cta")}</Link>
                <p className="text-center"><Link href="/" className="text-sm font-semibold underline text-[#636E72]">{t("install.web")}</Link></p>
            </main>
            <SiteFooter />
        </div>
    );
}
