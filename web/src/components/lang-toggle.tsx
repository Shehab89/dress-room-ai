"use client";

import { Languages } from "lucide-react";
import { useStore } from "@/lib/store";

export function LangToggle() {
    const { lang, setLang } = useStore();
    const next = lang === "en" ? "ar" : "en";
    return (
        <button
            type="button"
            onClick={() => setLang(next)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#1A2E4C]/15 text-sm font-semibold hover:bg-[#F4F7F6]"
            aria-label={next === "ar" ? "التبديل إلى العربية" : "Switch to English"}
        >
            <Languages className="w-4 h-4" />
            {next === "ar" ? "العربية" : "English"}
        </button>
    );
}
