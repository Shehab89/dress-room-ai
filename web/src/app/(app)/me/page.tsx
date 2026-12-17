"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Download, ImagePlus, Loader2, LogOut, MessageSquareHeart, Trash2, UserRound, UserX } from "lucide-react";
import { accountsEnabled, deleteAccount, signOut, useAccount } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { fileToDataUrl } from "@/lib/images";
import { ageFrom, bmiOf, fullness, inferShape, usualSizes } from "@/lib/sizes";
import { BodyShape } from "@/components/body-shape";
import { BudgetSlider, CitySearch, RegionPicker, StylePrefs } from "@/components/prefs";
import { Button, Card, buttonClass } from "@/components/ui-kit";
import { SHAPES_FOR } from "@/lib/wardrobe";

export default function MePage() {
    const { t, profile, updateProfile, items, events, resetAll, lang, setLang } = useStore();
    const account = useAccount();
    const suggested = inferShape(profile);
    const bmi = bmiOf(profile);
    const full = fullness(profile);
    // Men's names for the same shapes: "triangle" and "oval".
    const shapeSuffix = profile.wear === "men" ? ".men" : "";
    const fileRef = useRef<HTMLInputElement>(null);
    const faceRef = useRef<HTMLInputElement>(null);
    const [confirm, setConfirm] = useState(false);
    const [confirmAccount, setConfirmAccount] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState(false);

    // GDPR: a copy of everything the app keeps about you, as a JSON file.
    const downloadData = () => {
        const data = { exportedAt: new Date().toISOString(), account: account ?? null, profile, items, events };
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url; a.download = "dress-room-my-data.json"; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const removeAccount = async () => {
        if (!confirmAccount) { setConfirmAccount(true); return; }
        setDeleting(true); setDeleteError(false);
        try {
            await deleteAccount();
            resetAll();
            window.location.href = "/";
        } catch {
            setDeleteError(true); setDeleting(false); setConfirmAccount(false);
        }
    };

    const thisYear = new Date().getFullYear();
    const age = ageFrom(profile.birthYear);
    const usual = usualSizes(items);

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

            {accountsEnabled && account !== undefined && (
                <Card className="space-y-3">
                    <h2 className="text-lg font-bold">{t("auth.account")}</h2>
                    {account ? (
                        <div className="flex items-center gap-3">
                            <span className="w-11 h-11 rounded-full bg-[#1A2E4C] text-white flex items-center justify-center font-bold shrink-0">
                                {(account.name || account.email).charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                                {account.name && <p className="font-semibold truncate">{account.name}</p>}
                                <p className="text-sm text-[#636E72] truncate">{t("auth.signedInAs", { email: account.email })}</p>
                            </div>
                            <Button variant="ghost" onClick={() => signOut()}><LogOut className="w-4 h-4" />{t("auth.signOut")}</Button>
                        </div>
                    ) : (
                        <>
                            <p className="text-sm text-[#636E72]">{t("auth.accountHint")}</p>
                            <div className="grid grid-cols-2 gap-3">
                                <Link href="/signup" className={buttonClass("primary")}><UserRound className="w-4 h-4" />{t("auth.create")}</Link>
                                <Link href="/signin" className={buttonClass("outline")}>{t("auth.signIn")}</Link>
                            </div>
                        </>
                    )}
                </Card>
            )}

            {accountsEnabled && (
                <Card className="space-y-3 border-2 border-[#FF7F50]/30">
                    <h2 className="text-lg font-bold flex items-center gap-2"><MessageSquareHeart className="w-5 h-5 text-[#FF7F50]" />{t("fb.cardTitle")}</h2>
                    <p className="text-sm text-[#636E72]">{t("fb.cardBody")}</p>
                    <Link href="/feedback" className={buttonClass("accent", "w-full")}>{t("fb.cta")}</Link>
                </Card>
            )}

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

            <Card className="space-y-4">
                <div>
                    <h2 className="text-lg font-bold">{t("me.about")}</h2>
                    <p className="text-sm text-[#636E72] mt-1">{t("me.aboutHint")}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.birthYear")}</span>
                        <input type="number" inputMode="numeric" min={thisYear - 100} max={thisYear - 5} placeholder="1990"
                            value={profile.birthYear ?? ""}
                            onChange={(e) => updateProfile({ birthYear: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                        {age !== undefined && <span className="text-xs text-[#636E72]">{t("me.age", { n: age })}</span>}
                    </label>
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.height")}</span>
                        <input type="number" inputMode="numeric" min={100} max={230} placeholder="170"
                            value={profile.heightCm ?? ""}
                            onChange={(e) => updateProfile({ heightCm: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                    </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.shoulders")}</span>
                        <input type="number" inputMode="numeric" min={30} max={70} placeholder="46"
                            value={profile.shoulderCm ?? ""}
                            onChange={(e) => updateProfile({ shoulderCm: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-3 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                    </label>
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.chest")}</span>
                        <input type="number" inputMode="numeric" min={60} max={160} placeholder="100"
                            value={profile.chestCm ?? ""}
                            onChange={(e) => updateProfile({ chestCm: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-3 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                    </label>
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.waist")}</span>
                        <input type="number" inputMode="numeric" min={50} max={160} placeholder="84"
                            value={profile.waistCm ?? ""}
                            onChange={(e) => updateProfile({ waistCm: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-3 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                    </label>
                    <label className="block">
                        <span className="text-sm font-semibold">{t("me.hips")}</span>
                        <input type="number" inputMode="numeric" min={60} max={180} placeholder="100"
                            value={profile.hipCm ?? ""}
                            onChange={(e) => updateProfile({ hipCm: e.target.value ? Number(e.target.value) : undefined })}
                            className="mt-1 w-full min-h-12 px-3 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" />
                    </label>
                    <p className="col-span-2 text-xs text-[#636E72]">{t("me.measureHint")}</p>
                </div>
                <div>
                    <div className="flex items-baseline justify-between">
                        <span className="text-sm font-semibold">{t("me.weight")}</span>
                        <span className="text-lg font-bold">{profile.weightKg ? `${profile.weightKg} ${t("me.kg")}` : "—"}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                        <button type="button" aria-label="-1" onClick={() => updateProfile({ weightKg: Math.max(35, (profile.weightKg ?? 75) - 1) })}
                            className="w-10 h-10 rounded-full bg-[#F4F7F6] font-bold text-lg shrink-0">−</button>
                        <input type="range" min={35} max={180} step={1} value={profile.weightKg ?? 75} aria-label={t("me.weight")}
                            onChange={(e) => updateProfile({ weightKg: Number(e.target.value) })}
                            className="flex-1 accent-[#FF7F50]" />
                        <button type="button" aria-label="+1" onClick={() => updateProfile({ weightKg: Math.min(180, (profile.weightKg ?? 75) + 1) })}
                            className="w-10 h-10 rounded-full bg-[#F4F7F6] font-bold text-lg shrink-0">+</button>
                    </div>
                </div>
                <fieldset>
                    <legend className="text-sm font-semibold mb-1">{t("me.build")}</legend>
                    <p className="text-xs text-[#636E72] mb-2">
                        {suggested ? t("me.buildFromSizes", { build: t(`shape.${suggested}${shapeSuffix}`) }) : t("me.buildNeedSizes")}
                        {bmi ? ` · BMI ${bmi}` : ""}
                    </p>
                    <div className="grid grid-cols-5 gap-1.5">
                        {SHAPES_FOR[profile.wear === "men" ? "men" : "women"].map((sh) => {
                            const active = (profile.shape ?? suggested) === sh;
                            return (
                                <button key={sh} type="button" aria-pressed={profile.shape === sh}
                                    onClick={() => updateProfile({ shape: profile.shape === sh ? undefined : sh })}
                                    className={`relative rounded-2xl border-2 px-0.5 pt-2 pb-1.5 flex flex-col items-center gap-1 transition-colors ${active ? "border-[#FF7F50] bg-[#FF7F50]/5" : "border-transparent bg-[#F4F7F6]"}`}>
                                    <BodyShape shape={sh} woman={profile.wear !== "men"} full={full} className={`h-24 w-auto transition-opacity ${active ? "" : "opacity-60"}`} />
                                    <span className={`text-[11px] font-semibold leading-tight text-center ${active ? "text-[#1A2E4C]" : "text-[#636E72]"}`}>{t(`shape.${sh}${shapeSuffix}`)}</span>
                                    {!profile.shape && suggested === sh && (
                                        <span className="absolute -top-2 inset-x-0 mx-auto w-fit text-[9px] font-bold bg-[#FF7F50] text-white rounded-full px-1.5">{t("me.suggested")}</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-xs text-[#636E72] mt-2">{t("me.buildHint")}</p>
                </fieldset>
                <div>
                    <p className="text-sm font-semibold">{t("me.usualSizes")}</p>
                    {usual.length ? (
                        <>
                            <ul className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {usual.map((u) => (
                                    <li key={u.group} className="rounded-xl bg-[#F4F7F6] px-3 py-2">
                                        <span className="block text-xs text-[#636E72]">{t(`size.${u.group}`)}</span>
                                        <span className="font-bold">{u.size}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="text-xs text-[#636E72] mt-2">{t("me.usualSizesHint")}</p>
                        </>
                    ) : <p className="text-sm text-[#636E72] mt-1">{t("me.noUsualSizes")}</p>}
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
                <RegionPicker />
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
                <div className="pt-3 border-t border-[#1A2E4C]/10 space-y-2">
                    <p className="font-semibold">{t("me.facePhoto")}</p>
                    <p className="text-sm text-[#636E72]">{t("me.facePhotoHint")}</p>
                    <input ref={faceRef} type="file" accept="image/*" capture="user" className="sr-only" onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) updateProfile({ facePhoto: await fileToDataUrl(f, 1024, 0.9) });
                    }} />
                    <div className="flex items-center gap-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {profile.facePhoto && <img src={profile.facePhoto} alt={t("me.facePhoto")} className="w-20 h-20 object-cover rounded-full" />}
                        <Button variant="outline" onClick={() => faceRef.current?.click()}><ImagePlus className="w-4 h-4" />{profile.facePhoto ? t("preview.changePhoto") : t("me.addFace")}</Button>
                        {profile.facePhoto && <Button variant="ghost" onClick={() => updateProfile({ facePhoto: undefined })}>{t("me.removePhoto")}</Button>}
                    </div>
                </div>
            </Card>

            <Card className="space-y-3">
                <h2 className="text-lg font-bold">{t("me.data")}</h2>
                <p className="text-sm text-[#636E72]">{t("me.dataBody")} <Link href="/privacy" className="underline font-semibold">{t("footer.privacy")}</Link></p>
                <p className="text-sm text-[#636E72]"><Link href="/about" className="underline font-semibold">{t("footer.about")}</Link> · <Link href="/premium" className="underline font-semibold">{t("premium.premium")}</Link> · {t("about.builtBy")}</p>
                <div className="flex flex-wrap gap-3">
                    <Button variant="outline" className={confirm ? "!border-red-500 !text-red-600" : ""} onClick={() => {
                        if (!confirm) { setConfirm(true); return; }
                        resetAll(); setConfirm(false);
                    }}>
                        <Trash2 className="w-4 h-4" />{confirm ? t("me.confirmDelete") : t("me.deleteAll")}
                    </Button>
                    <Button variant="ghost" onClick={downloadData}><Download className="w-4 h-4" />{t("me.download")}</Button>
                </div>
                {account && (
                    <div className="pt-3 border-t border-[#1A2E4C]/10 space-y-2">
                        <p className="text-sm text-[#636E72]">{t("me.deleteAccountBody")}</p>
                        <Button variant="outline" disabled={deleting} className={confirmAccount ? "!border-red-500 !text-red-600" : ""} onClick={removeAccount}>
                            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}
                            {confirmAccount ? t("me.confirmDeleteAccount") : t("me.deleteAccount")}
                        </Button>
                        {deleteError && <p role="alert" className="text-sm text-red-500">{t("auth.err.generic")}</p>}
                    </div>
                )}
            </Card>
        </div>
    );
}
