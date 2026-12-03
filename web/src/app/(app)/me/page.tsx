"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { fileToDataUrl } from "@/lib/images";
import { sampleWardrobe } from "@/lib/catalog";
import { BudgetSlider, CitySearch, StylePrefs } from "@/components/prefs";
import { Button, Card } from "@/components/ui-kit";

export default function MePage() {
    const { t, profile, updateProfile, items, addItems, resetAll, lang, setLang } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const [confirm, setConfirm] = useState(false);

    // Sizes the user has entered, grouped by brand: the basis for size advice.
    const sizes = new Map<string, string[]>();
    for (const i of items) if (i.brand && i.size) {
        const k = i.brand;
        const v = `${t(`cat.${i.category}`)} ${i.size}`;
        sizes.set(k, [...new Set([...(sizes.get(k) ?? []), v])]);
    }

    return (
        <div className="space-y-5">
            <h1 className="text-2xl sm:text-3xl font-bold">{t("me.title")}</h1>

            <Card className="space-y-4">
                <label className="block">
                    <span className="font-semibold">{t("start.name")}</span>
                    <input value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder={t("start.namePlaceholder")} autoComplete="given-name"
                        className="mt-2 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                </label>
                <div>
                    <p className="font-semibold mb-2">{t("me.language")}</p>
                    <div className="grid grid-cols-2 gap-2">
                        <Button variant={lang === "en" ? "primary" : "outline"} onClick={() => setLang("en")}>English</Button>
                        <Button variant={lang === "ar" ? "primary" : "outline"} onClick={() => setLang("ar")}>العربية</Button>
                    </div>
                </div>
            </Card>

            <Card className="space-y-3">
                <h2 className="text-lg font-bold">{t("me.style")}</h2>
                <StylePrefs />
            </Card>

            <Card className="space-y-5">
                <div>
                    <h2 className="text-lg font-bold mb-2">{t("prefs.city")}</h2>
                    <p className="text-sm text-[#636E72] mb-3">{t("prefs.cityHint")}</p>
                    <CitySearch />
                </div>
                <BudgetSlider />
            </Card>

            <Card className="space-y-3">
                <h2 className="text-lg font-bold">{t("me.sizes")}</h2>
                {sizes.size ? (
                    <ul className="divide-y divide-[#1A2E4C]/5">
                        {[...sizes.entries()].map(([brand, list]) => (
                            <li key={brand} className="flex justify-between gap-4 py-2 text-sm"><span className="font-semibold">{brand}</span><span className="text-[#636E72] text-end">{list.join(" · ")}</span></li>
                        ))}
                    </ul>
                ) : <p className="text-sm text-[#636E72]">{t("me.noSizes")}</p>}
            </Card>

            <Card className="space-y-3">
                <h2 className="text-lg font-bold">{t("me.photo")}</h2>
                <p className="text-sm text-[#636E72]">{t("preview.needPhoto")}</p>
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) updateProfile({ photo: await fileToDataUrl(f, 1024, 0.85) });
                }} />
                <div className="flex items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {profile.photo && <img src={profile.photo} alt={t("preview.photoAlt")} className="w-20 h-24 object-cover rounded-xl" />}
                    <Button variant="outline" onClick={() => fileRef.current?.click()}><ImagePlus className="w-4 h-4" />{profile.photo ? t("preview.changePhoto") : t("preview.addPhoto")}</Button>
                    {profile.photo && <Button variant="ghost" onClick={() => updateProfile({ photo: undefined })}>{t("me.removePhoto")}</Button>}
                </div>
            </Card>

            <Card className="space-y-3">
                <h2 className="text-lg font-bold">{t("me.data")}</h2>
                <p className="text-sm text-[#636E72]">{t("me.dataBody")} <Link href="/privacy" className="underline font-semibold">{t("footer.privacy")}</Link></p>
                <div className="flex flex-wrap gap-3">
                    {items.length === 0 && <Button variant="outline" onClick={() => addItems(sampleWardrobe(lang, profile.wear))}>{t("today.trySample")}</Button>}
                    <Button variant="outline" className={confirm ? "!border-red-500 !text-red-600" : ""} onClick={() => {
                        if (!confirm) { setConfirm(true); return; }
                        resetAll(); setConfirm(false);
                    }}>
                        <Trash2 className="w-4 h-4" />{confirm ? t("me.confirmDelete") : t("me.deleteAll")}
                    </Button>
                </div>
            </Card>
        </div>
    );
}
