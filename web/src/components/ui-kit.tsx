"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export function Chip({ selected, onClick, children, className = "" }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
    return (
        <button type="button" onClick={onClick} aria-pressed={selected}
            className={`min-h-11 px-4 py-2 rounded-full border text-sm font-semibold transition-all whitespace-nowrap ${selected
                ? "bg-[#1A2E4C] border-[#1A2E4C] text-white shadow-sm"
                : "bg-white border-[#1A2E4C]/15 text-[#1A2E4C] hover:border-[#1A2E4C]/40"} ${className}`}>
            {children}
        </button>
    );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
    return (
        <label className="flex items-start justify-between gap-4 p-4 bg-white rounded-2xl border border-[#1A2E4C]/10 cursor-pointer">
            <span>
                <span className="block font-semibold">{label}</span>
                {hint && <span className="block text-sm text-[#636E72] mt-0.5">{hint}</span>}
            </span>
            <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
            <span aria-hidden="true" className={`relative shrink-0 w-12 h-7 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#FF7F50] ${checked ? "bg-[#FF7F50]" : "bg-slate-300"}`}>
                <span className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${checked ? "start-6" : "start-1"}`} />
            </span>
        </label>
    );
}

type Variant = "primary" | "accent" | "ghost" | "outline";

export function buttonClass(variant: Variant = "primary", className = "") {
    const styles = {
        primary: "bg-[#1A2E4C] text-white hover:bg-[#1A2E4C]/90",
        accent: "bg-[#FF7F50] text-white hover:bg-[#ff6a35]",
        outline: "bg-white border border-[#1A2E4C]/20 text-[#1A2E4C] hover:border-[#1A2E4C]",
        ghost: "text-[#1A2E4C] hover:bg-[#1A2E4C]/5",
    }[variant];
    return `inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-full font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7F50] focus-visible:ring-offset-2 ${styles} ${className}`;
}

export function Button({ variant = "primary", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
    return <button {...props} className={buttonClass(variant, className)} />;
}

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({ open, onClose, title, children, closeLabel }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; closeLabel: string }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
    }, [open, onClose]);

    return (
        <AnimatePresence>
            {open && (
                <motion.div key="sheet" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="absolute inset-0 bg-[#1A2E4C]/40" onClick={onClose} />
                    <motion.div role="dialog" aria-modal="true" aria-label={title}
                        initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: "spring", damping: 30, stiffness: 320 }}
                        className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold">{title}</h2>
                            <button type="button" onClick={onClose} aria-label={closeLabel} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#F4F7F6]">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        {children}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function Card({ className = "", children }: { className?: string; children: React.ReactNode }) {
    return <section className={`bg-white rounded-3xl border border-[#1A2E4C]/5 shadow-sm p-5 ${className}`}>{children}</section>;
}
