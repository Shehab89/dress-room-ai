"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Plus, ShoppingBag, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { AiEngineError, analyzeItem, productFromLink } from "@/lib/ai-engine";
import { applyAnalysis, toItem, type Draft } from "@/lib/item-ai";
import { dataUrlToBlob } from "@/lib/images";
import { CATEGORIES, defaultsFor, newId, processPhoto, today, type Category, type Item } from "@/lib/wardrobe";
import { ItemVisual } from "./item-visual";
import { Button, Chip } from "./ui-kit";

/**
 * Store pieces added to a look for the try-on: a product link (Namshi, Zara…) or a
 * photo or screenshot of something bought. Each one takes the place of the
 * outfit's piece of the same kind.
 */
export function withExtras(base: Item[], extras: Item[]): Item[] {
    const replaced = new Set<Category>(extras.map((e) => e.category));
    // A dress replaces top and bottom; a top or bottom replaces a dress.
    if (replaced.has("dress")) { replaced.add("top"); replaced.add("bottom"); }
    if (replaced.has("top") || replaced.has("bottom")) replaced.add("dress");
    // Accessories stack; everything else is swapped.
    return [...extras, ...base.filter((i) => !replaced.has(i.category) || i.category === "accessory")];
}

export function StoreProducts({ extras, setExtras, disabled }: { extras: Item[]; setExtras: (x: Item[]) => void; disabled?: boolean }) {
    const { t, lang, addItems } = useStore();
    const [open, setOpen] = useState(false);
    const [link, setLink] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<Draft | null>(null);
    const [saved, setSaved] = useState<Set<string>>(new Set());
    const fileRef = useRef<HTMLInputElement>(null);

    const read = async (photo: Blob, title?: string | null, brand?: string | null) => {
        const { dataUrl, color } = await processPhoto(photo, 640);
        const draft: Draft = {
            id: newId(), category: null, color, warmth: 2, formality: 2, longSleeves: true, longLength: true,
            photo: dataUrl, photoClean: true, name: title ?? undefined, brand: brand ?? undefined, wornDates: [], addedAt: today(),
        };
        let done = draft;
        try { done = applyAnalysis(draft, await analyzeItem(await dataUrlToBlob(dataUrl), lang)); } catch { /* pick the kind by hand */ }
        if (done.category) { setExtras([...extras.filter((e) => e.category !== done.category || e.category === "accessory"), toItem(done)]); setOpen(false); }
        else setPending(done);
    };
    const fromLink = async () => {
        if (!link.trim()) return;
        setBusy(true); setError(null);
        try {
            const p = await productFromLink(link.trim());
            await read(await dataUrlToBlob(p.image), p.title, p.brand);
            setLink("");
        } catch (e) { setError(e instanceof AiEngineError && lang === "en" ? e.message : t("add.linkError")); }
        setBusy(false);
    };
    const fromPhoto = async (file?: File) => {
        if (!file) return;
        setBusy(true); setError(null);
        try { await read(file); } catch { setError(t("add.photoError")); }
        setBusy(false);
        if (fileRef.current) fileRef.current.value = "";
    };
    const pick = (c: Category) => {
        if (!pending) return;
        setExtras([...extras, toItem({ ...pending, ...defaultsFor(c), category: c, id: pending.id })]);
        setPending(null); setOpen(false);
    };
    const keep = (item: Item) => { if (addItems([{ ...item, addedAt: today() }])) setSaved(new Set(saved).add(item.id)); };

    return (
        <div className="rounded-2xl bg-[#F4F7F6] p-3 space-y-3">
            {extras.map((e) => (
                <div key={e.id} className="flex items-center gap-3">
                    <ItemVisual item={e} compact className="w-12 h-14 rounded-xl ring-2 ring-[#FF7F50] shrink-0" />
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate">{e.name ?? t(`cat.${e.category}`)}</p>
                        <p className="text-xs text-[#636E72]">{e.brand ? `${e.brand} · ` : ""}{t("tryStore.inLook")}</p>
                        {saved.has(e.id)
                            ? <p className="text-xs font-semibold text-emerald-700">{t("tryStore.saved")}</p>
                            : <button type="button" onClick={() => keep(e)} className="text-xs font-semibold underline text-[#1A2E4C]">{t("tryStore.bought")}</button>}
                    </div>
                    <button type="button" onClick={() => setExtras(extras.filter((x) => x.id !== e.id))} aria-label={t("tryStore.remove")} className="p-2 rounded-full hover:bg-white" disabled={disabled}><X className="w-4 h-4" /></button>
                </div>
            ))}
            {!open ? (
                <button type="button" onClick={() => setOpen(true)} disabled={disabled} className="w-full flex items-center justify-center gap-2 min-h-11 rounded-xl border border-dashed border-[#1A2E4C]/25 text-sm font-semibold">
                    <ShoppingBag className="w-4 h-4 text-[#FF7F50]" />{extras.length ? t("tryStore.addAnother") : t("tryStore.add")}<Plus className="w-4 h-4" />
                </button>
            ) : pending ? (
                <div className="space-y-2">
                    <p className="text-sm font-semibold">{t("tryStore.whatIsIt")}</p>
                    <div className="flex flex-wrap gap-2">{CATEGORIES.map((c) => <Chip key={c} selected={false} className="!min-h-10 text-sm" onClick={() => pick(c)}>{t(`cat.${c}`)}</Chip>)}</div>
                </div>
            ) : (
                <div className="space-y-2">
                    <p className="text-sm text-[#636E72]">{t("tryStore.hint")}</p>
                    <div className="flex gap-2">
                        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" inputMode="url" dir="ltr"
                            className="flex-1 min-w-0 min-h-11 px-3 rounded-xl bg-white border border-[#1A2E4C]/10" onKeyDown={(e) => e.key === "Enter" && fromLink()} />
                        <Button className="!min-h-11" onClick={fromLink} disabled={busy || !link.trim()}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}{t("tryStore.use")}</Button>
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => fromPhoto(e.target.files?.[0])} />
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="flex items-center gap-2 text-sm font-semibold underline"><ImagePlus className="w-4 h-4" />{t("tryStore.photo")}</button>
                    {error && <p role="alert" className="text-sm text-amber-800">{error}</p>}
                </div>
            )}
        </div>
    );
}
