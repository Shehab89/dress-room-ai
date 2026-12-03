"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { LangToggle } from "./lang-toggle";
import { useStore } from "@/lib/store";

/** Shared frame for sign in, sign up and password pages. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
    const { t } = useStore();
    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-b from-white to-[#F4F7F6]">
            <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                <BrandLogo size="sm" />
                <LangToggle />
            </header>
            <main className="flex-grow flex items-start sm:items-center justify-center px-4 py-8">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-3xl shadow-xl shadow-[#1A2E4C]/5 border border-[#1A2E4C]/5 p-6 sm:p-8">
                        <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-heading)" }}>{title}</h1>
                        {subtitle && <p className="text-[#636E72] mt-1">{subtitle}</p>}
                        <div className="mt-6">{children}</div>
                    </div>
                    {footer && <div className="text-center text-sm text-[#636E72] mt-6">{footer}</div>}
                    <p className="text-center text-xs text-[#636E72] mt-6">
                        <Link href="/about" className="hover:text-[#1A2E4C]">{t("about.builtBy")}</Link>
                        {" · "}
                        <Link href="/privacy" className="hover:text-[#1A2E4C]">{t("footer.privacy")}</Link>
                    </p>
                </div>
            </main>
        </div>
    );
}

const inputClass = "mt-1 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none transition-colors";

export function TextField({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <label className="block">
            <span className="text-sm font-semibold">{label}</span>
            <input {...props} className={inputClass} />
        </label>
    );
}

export function PasswordField({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
    const { t } = useStore();
    const [show, setShow] = useState(false);
    return (
        <label className="block">
            <span className="text-sm font-semibold">{label}</span>
            <span className="relative block">
                <input {...props} type={show ? "text" : "password"} className={`${inputClass} pe-12`} />
                <button type="button" onClick={() => setShow(!show)} aria-label={t(show ? "auth.hide" : "auth.show")}
                    className="absolute top-1 end-1 w-10 h-10 mt-1 rounded-lg flex items-center justify-center text-[#636E72] hover:text-[#1A2E4C]">
                    {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
            </span>
        </label>
    );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
    return (
        <button type="submit" disabled={busy}
            className="w-full min-h-12 rounded-full bg-[#1A2E4C] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#1A2E4C]/90 disabled:opacity-60">
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}{children}
        </button>
    );
}

export function FormMessage({ error, children }: { error?: boolean; children: React.ReactNode }) {
    return (
        <p role={error ? "alert" : "status"} className={`text-sm rounded-xl px-4 py-3 ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
            {children}
        </p>
    );
}
