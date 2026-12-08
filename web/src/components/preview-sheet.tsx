"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Download, ImagePlus, Loader2, Share2, Sparkles, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { accountsEnabled, aiCreditsLeft } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { generateTryOn, AiEngineError, engineAwake, wakeEngine } from "@/lib/ai-engine";
import { dataUrlToBlob, fileToDataUrl } from "@/lib/images";
import { describe } from "@/lib/stylist";
import { fullness, inferShape, personSummary } from "@/lib/sizes";
import { BodyShape } from "./body-shape";
import { StoreProducts, withExtras } from "./store-product";
import type { Item } from "@/lib/wardrobe";
import { Button, Sheet, buttonClass } from "./ui-kit";

// Pictures already made for the same photo and outfit are kept on the phone, so
// opening the same look again costs nothing. "Try again" always makes a new one.
const CACHE = "dr-tryon-v1";
const MAX_CACHED = 12;

async function lookKey(parts: string[]): Promise<string | null> {
    try {
        const bytes = new TextEncoder().encode(parts.join("\u0000"));
        const hash = await crypto.subtle.digest("SHA-256", bytes);
        return `/__tryon/${[...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
    } catch { return null; }
}

async function cachedLook(key: string | null): Promise<Blob | null> {
    if (!key || typeof caches === "undefined") return null;
    try { return (await (await caches.open(CACHE)).match(key))?.blob() ?? null; } catch { return null; }
}

async function keepLook(key: string | null, blob: Blob) {
    if (!key || typeof caches === "undefined") return;
    try {
        const c = await caches.open(CACHE);
        await c.put(key, new Response(blob, { headers: { "Content-Type": blob.type || "image/png" } }));
        const keys = await c.keys();
        for (const old of keys.slice(0, Math.max(0, keys.length - MAX_CACHED))) await c.delete(old);
    } catch { /* storage full or blocked: not worth failing over */ }
}

// Rough timings: about 20 s to draw the look, plus up to 50 s when the engine was asleep.
const expected = (cold: boolean) => (cold ? 65 : 22);
/** Progress that slows near the end instead of stopping at 100%. */
const progressPercent = (s: number, cold: boolean) => Math.round(95 * (1 - Math.exp(-s / (expected(cold) / 2))));
function progressStep(s: number, cold: boolean): string {
    const warm = cold ? 45 : 0;
    if (s < warm) return "preview.step.wake";
    if (s - warm < 6) return "preview.step.read";
    if (s - warm < 16) return "preview.step.dress";
    return "preview.step.finish";
}

const NO_EXTRAS: Item[] = [];

/** "See it on me": AI image of the user wearing the outfit (needs the AI engine). */
export function PreviewSheet({ open, onClose, items: base, extras: initialExtras = NO_EXTRAS }: { open: boolean; onClose: () => void; items: Item[]; extras?: Item[] }) {
    // Store pieces added to this look (a product link, a shop idea or something just bought).
    const [extras, setExtras] = useState<Item[]>(initialExtras);
    const [extrasFor, setExtrasFor] = useState(initialExtras);
    if (initialExtras !== extrasFor) { setExtrasFor(initialExtras); setExtras(initialExtras); }
    const items = withExtras(base, extras);
    const { t, lang, profile, updateProfile, items: wardrobe } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const [result, setResult] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fromCache, setFromCache] = useState(false);
    // AI pictures left for this tester (-1 unlimited, null unknown), and whether they must sign in first.
    const [credits, setCredits] = useState<number | null>(null);
    const [needAccount, setNeedAccount] = useState(false);
    useEffect(() => {
        if (!open) return;
        aiCreditsLeft().then(setCredits, () => setCredits(null));
        const onCredits = (e: Event) => setCredits((e as CustomEvent<number>).detail);
        window.addEventListener("dr:credits", onCredits);
        return () => window.removeEventListener("dr:credits", onCredits);
    }, [open]);
    const abortRef = useRef<AbortController | null>(null);
    const lastVariant = useRef(0);
    // No photo of themselves: show the outfit on a faceless mannequin with their build.
    const [mannequin, setMannequin] = useState(false);
    const noFace = mannequin || !profile.photo;
    const blobRef = useRef<Blob | null>(null);

    useEffect(() => () => abortRef.current?.abort(), []);
    useEffect(() => { if (open) wakeEngine(); }, [open]);
    // Seconds since "Generate", for the progress bar and messages.
    const [elapsed, setElapsed] = useState(0);
    const coldStart = useRef(false);
    useEffect(() => {
        if (!loading) return;
        const started = Date.now();
        const id = setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 500);
        return () => { clearInterval(id); setElapsed(0); };
    }, [loading]);
    useEffect(() => () => { if (result) URL.revokeObjectURL(result); }, [result]);

    const close = () => { abortRef.current?.abort(); setLoading(false); setError(null); setResult(null); onClose(); };

    const onPhoto = async (file?: File) => {
        if (!file) return;
        try { updateProfile({ photo: await fileToDataUrl(file, 1024, 0.85) }); } catch { setError(t("add.photoError")); }
    };

    const generate = async (fresh = false) => {
        if (!profile.photo && !mannequin) return;
        abortRef.current?.abort();
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        setLoading(true); setError(null); setNeedAccount(false); setResult(null); setFromCache(false);
        coldStart.current = !engineAwake();
        try {
            // Pieces with a photo are sent as pictures so the AI copies the real garment;
            // the text lists them in the same order, then the rest.
            // Shoes go first so their photo is never the one left out, and are tagged so the
            // engine can give the feet their own rule (the AI tends to invent shoes otherwise).
            const rank = (i: (typeof items)[number]) => (i.category === "shoes" ? 0 : 1);
            const withPhoto = items.filter((i) => i.photo).sort((a, b) => rank(a) - rank(b)).slice(0, 6);
            const ordered = [...withPhoto, ...items.filter((i) => !withPhoto.includes(i))];
            const prompt = ordered.map((i) => (i.category === "shoes" ? `shoes: ${describe(i)}` : describe(i))).join("; ") + (profile.modest ? "; long sleeves and full-length coverage" : "");
            const person = personSummary(profile, wardrobe);
            const gender = profile.wear === "all" ? "" : profile.wear;
            const key = await lookKey([noFace ? "mannequin" : profile.photo! + (profile.facePhoto ?? ""), prompt, person, gender, ...withPhoto.map((i) => i.photo!)]);
            let blob = fresh ? null : await cachedLook(key);
            if (blob) setFromCache(true);
            else {
                const garments = await Promise.all(withPhoto.map((i) => dataUrlToBlob(i.photo!)));
                // A different pose and setting each time, like a lookbook: each outfit gets its own
                // shot, and "Try again" picks a new one.
                const variant = fresh || !key ? (lastVariant.current + 1 + Math.floor(Math.random() * 5)) % 48 : parseInt(key.slice(-6), 16) % 48;
                lastVariant.current = variant;
                blob = await generateTryOn(noFace ? null : await dataUrlToBlob(profile.photo!), prompt, ctrl.signal, { garments, person, gender, variant, face: !noFace && profile.facePhoto ? await dataUrlToBlob(profile.facePhoto) : undefined });
                await keepLook(key, blob);
            }
            if (ctrl.signal.aborted) return;
            blobRef.current = blob;
            setResult(URL.createObjectURL(blob));
        } catch (e) {
            if ((e as Error).name === "AbortError") return;
            // Engine messages are English; only show them when there's no translated equivalent.
            if (e instanceof AiEngineError && e.status === 401) { setError(t("preview.signInNeeded")); setNeedAccount(true); }
            else if (e instanceof AiEngineError && e.status === 403) { setError(t("preview.noCredits")); setCredits(0); }
            else if (e instanceof AiEngineError && e.status === 503) setError(t("preview.notConfigured"));
            else if (e instanceof AiEngineError && e.status === 402) setError(t("preview.needsBilling"));
            else if (e instanceof AiEngineError && lang === "en") setError(e.message);
            else setError(t("preview.error"));
        } finally {
            if (!ctrl.signal.aborted) setLoading(false);
        }
    };

    // Share the picture to WhatsApp (or any app) to ask a friend. Phones get the
    // system share sheet with the image attached; elsewhere, open WhatsApp with a
    // message and save the picture so it can be attached by hand.
    const share = async () => {
        const blob = blobRef.current;
        if (!blob) return;
        const text = t("preview.shareText", { url: `${window.location.origin}/` });
        const file = new File([blob], "dress-room-look.png", { type: blob.type || "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
            try { await navigator.share({ files: [file], text }); return; }
            catch (e) { if ((e as Error).name === "AbortError") return; }
        }
        const a = document.createElement("a");
        a.href = result!; a.download = "dress-room-look.png"; a.click();
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    };

    return (
        <Sheet open={open} onClose={close} title={t("preview.title")} closeLabel={t("common.close")}>
            <div className="space-y-4">
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
                {!profile.photo && !mannequin ? (
                    <>
                        <p className="text-[#636E72]">{t("preview.needPhoto")}</p>
                        <Button className="w-full" onClick={() => fileRef.current?.click()}><ImagePlus className="w-5 h-5" />{t("preview.addPhoto")}</Button>
                        <Button variant="outline" className="w-full" onClick={() => setMannequin(true)}><UserRound className="w-5 h-5" />{t("preview.mannequin")}</Button>
                        <p className="text-xs text-[#636E72]">{t("preview.privacy")} {t("preview.mannequinHint")}</p>
                    </>
                ) : (
                    <>
                        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F4F7F6]">
                            {result || !noFace
                                // eslint-disable-next-line @next/next/no-img-element
                                ? <img src={result ?? profile.photo} alt={result ? t("preview.resultAlt") : t("preview.photoAlt")} className="w-full h-full object-cover" />
                                : <div className="w-full h-full flex items-center justify-center"><BodyShape shape={profile.shape ?? inferShape(profile) ?? "rectangle"} woman={profile.wear !== "men"} full={fullness(profile)} className="h-4/5 w-auto opacity-80" /></div>}
                            {loading && (
                                <div className="absolute inset-0 bg-white/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-center p-6">
                                    <Loader2 className="w-8 h-8 animate-spin text-[#FF7F50]" />
                                    <p className="font-semibold">{t(progressStep(elapsed, coldStart.current))}</p>
                                    <div className="w-full max-w-56 h-2 rounded-full bg-[#1A2E4C]/10 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent(elapsed, coldStart.current)}>
                                        <div className="h-full bg-[#FF7F50] transition-all duration-500" style={{ width: `${progressPercent(elapsed, coldStart.current)}%` }} />
                                    </div>
                                    <p className="text-sm text-[#636E72]">{t(coldStart.current && elapsed < 40 ? "preview.waitCold" : "preview.wait")} · {elapsed}s</p>
                                </div>
                            )}
                        </div>
                        <StoreProducts extras={extras} setExtras={(x) => { setExtras(x); setResult(null); }} disabled={loading} />
                        {fromCache && result && <p className="text-xs text-[#636E72]">{t("preview.cached")}</p>}
                        {error && <p role="alert" className="flex gap-2 text-sm text-red-600"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{error}</p>}
                        {!noFace && !profile.facePhoto && !loading && <p className="text-xs text-[#636E72] text-center">{t("preview.addSelfie")} <Link href="/me" className="underline font-semibold">{t("nav.me")}</Link></p>}
                        {needAccount && <div className="grid grid-cols-2 gap-3"><Link href="/signup" className={buttonClass("primary")}>{t("auth.create")}</Link><Link href="/signin" className={buttonClass("outline")}>{t("auth.signIn")}</Link></div>}
                        {credits !== null && credits >= 0 && <p className={`text-xs text-center ${credits === 0 ? "text-red-600 font-semibold" : "text-[#636E72]"}`}>{t("preview.creditsLeft", { n: credits })}</p>}
                        {credits === 0 && !result && <Link href="/feedback" className={buttonClass("accent", "w-full")}><Star className="w-4 h-4" />{t("fb.cta")}</Link>}
                        {result ? (
                            <>
                            <Button className="w-full !bg-[#25D366] !text-white" onClick={share}><Share2 className="w-4 h-4" />{t("preview.share")}</Button>
                            <div className="flex gap-3">
                                <a href={result} download="dress-room-look.png" className={buttonClass("outline", "flex-1")}><Download className="w-4 h-4" />{t("preview.save")}</a>
                                <Button className="flex-1" onClick={() => generate(true)}>{t("preview.again")}</Button>
                            </div>
                            {accountsEnabled && <Link href="/feedback" className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#FF7F50] underline underline-offset-4"><Star className="w-4 h-4" />{t("fb.afterTryon")}</Link>}
                            </>
                        ) : (
                            <div className="flex gap-3">
                                <Button variant="outline" onClick={() => { setMannequin(false); fileRef.current?.click(); }} disabled={loading}>{noFace ? t("preview.addPhoto") : t("preview.changePhoto")}</Button>
                                <Button variant="accent" className="flex-1" onClick={() => generate()} disabled={loading}><Sparkles className="w-4 h-4" />{t("preview.generate")}</Button>
                            </div>
                        )}
                        <p className="text-xs text-[#636E72]">{t("preview.disclaimer")}</p>
                    </>
                )}
            </div>
        </Sheet>
    );
}
