"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Sparkles, Trash2, Undo2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { AiEngineError, cleanPhoto } from "@/lib/ai-engine";
import { dataUrlToBlob, fileToDataUrl } from "@/lib/images";
import { describe } from "@/lib/stylist";
import { brandsFor, MATERIALS, PATTERNS, SIZE_SYSTEMS, sizeSystemsFor, typeDefaults, typesFor, warmthWithMaterial } from "@/lib/clothing-db";
import {
    CATEGORIES, COLORS, defaultsFor, newId, processPhoto, today,
    type Category, type Item, type Level,
} from "@/lib/wardrobe";
import { ItemVisual } from "./item-visual";
import { Button, Chip, Sheet } from "./ui-kit";

type Draft = Omit<Item, "category"> & { category: Category | null };

const blankDraft = (photo?: string, color: Item["color"] = "black"): Draft => ({
    id: newId(), category: null, color, warmth: 2, formality: 1, longSleeves: true, longLength: true,
    photo, wornDates: [], addedAt: today(),
});

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#636E72]">{label}</legend>
            {children}
        </fieldset>
    );
}

const inputClass = "mt-1 w-full min-h-11 px-3 rounded-xl bg-white border border-[#1A2E4C]/10 text-[#1A2E4C] font-normal";

/** Size picker built from the size systems that fit the item, with a free-text fallback. */
function SizeField({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
    const { t, lang, profile } = useStore();
    const systems = draft.category ? sizeSystemsFor(draft.category, draft.type, profile.wear) : ["letter" as const];
    const known = systems.flatMap((s) => SIZE_SYSTEMS[s].values);
    const [custom, setCustom] = useState(!!draft.size && !known.includes(draft.size));
    if (systems[0] === "one") return null;
    return (
        <label className="text-sm font-semibold text-[#636E72]">{t("item.size")}
            {custom ? (
                <input value={draft.size ?? ""} onChange={(e) => set({ size: e.target.value })} placeholder="M / 40" autoFocus className={inputClass} />
            ) : (
                <select value={draft.size ?? ""} className={inputClass}
                    onChange={(e) => (e.target.value === "__other" ? setCustom(true) : set({ size: e.target.value || undefined }))}>
                    <option value="">{t("item.sizeNone")}</option>
                    {systems.map((s) => (
                        <optgroup key={s} label={SIZE_SYSTEMS[s][lang]}>
                            {SIZE_SYSTEMS[s].values.map((v) => <option key={`${s}-${v}`} value={v}>{v}</option>)}
                        </optgroup>
                    ))}
                    <option value="__other">{t("item.sizeOther")}</option>
                </select>
            )}
        </label>
    );
}

function DraftForm({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
    const { t, lang, profile } = useStore();
    const set = (p: Partial<Draft>) => setDraft({ ...draft, ...p });
    const level = (key: "warmth" | "formality") => (
        <div className="grid grid-cols-3 gap-2">
            {([1, 2, 3] as Level[]).map((l) => (
                <Chip key={l} selected={draft[key] === l} onClick={() => set({ [key]: l })} className="px-2">{t(`${key}.${l}`)}</Chip>
            ))}
        </div>
    );
    const showSleeves = draft.category === "top" || draft.category === "dress" || draft.category === "outer";
    const showLength = draft.category === "bottom" || draft.category === "dress";
    const types = draft.category ? typesFor(draft.category, profile.wear) : [];
    const brandList = brandsFor(profile.wear);

    return (
        <div className="space-y-5">
            <Field label={t("item.category")}>
                <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                        <Chip key={c} selected={draft.category === c}
                            onClick={() => draft.category !== c && set({ category: c, ...defaultsFor(c), type: undefined, material: undefined, id: draft.id })}>
                            {t(`cat.${c}`)}
                        </Chip>
                    ))}
                </div>
            </Field>

            {types.length > 0 && (
                <Field label={t("item.type")}>
                    <div className="flex flex-wrap gap-2">
                        {types.map((g) => (
                            <Chip key={g.id} selected={draft.type === g.id} className="!min-h-10 text-sm"
                                onClick={() => set(draft.type === g.id ? { type: undefined } : typeDefaults(g))}>
                                {g[lang]}
                            </Chip>
                        ))}
                    </div>
                </Field>
            )}

            <Field label={t("item.color")}>
                <div className="flex flex-wrap gap-2">
                    {COLORS.map((c) => (
                        <button key={c.id} type="button" onClick={() => set({ color: c.id })} aria-pressed={draft.color === c.id} aria-label={t(`color.${c.id}`)} title={t(`color.${c.id}`)}
                            className={`w-10 h-10 rounded-full border-2 transition-transform ${draft.color === c.id ? "border-[#FF7F50] scale-110" : "border-[#1A2E4C]/10"}`}
                            style={{ background: c.id === "multi" ? "conic-gradient(#e57c2f, #e8c23a, #2f7d55, #3a7bd5, #7d5ba6, #e57c2f)" : c.hex }} />
                    ))}
                </div>
                <p className="text-sm text-[#636E72]">{t(`color.${draft.color}`)}</p>
            </Field>

            <Field label={t("item.pattern")}>
                <div className="flex flex-wrap gap-2">
                    {PATTERNS.map((p) => (
                        <Chip key={p.id} selected={(draft.pattern ?? "solid") === p.id} className="!min-h-10 text-sm"
                            onClick={() => set({ pattern: p.id === "solid" ? undefined : p.id })}>{p[lang]}</Chip>
                    ))}
                </div>
            </Field>

            {draft.category && draft.category !== "shoes" && (
                <Field label={t("item.warmth")}>{level("warmth")}</Field>
            )}
            {draft.category && <Field label={t("item.formality")}>{level("formality")}</Field>}

            {(showSleeves || showLength) && (
                <div className="flex flex-wrap gap-2">
                    {showSleeves && <Chip selected={draft.longSleeves} onClick={() => set({ longSleeves: !draft.longSleeves })}>{t("item.longSleeves")}</Chip>}
                    {showLength && <Chip selected={draft.longLength} onClick={() => set({ longLength: !draft.longLength })}>{t("item.longLength")}</Chip>}
                </div>
            )}

            <details className="group rounded-2xl bg-[#F4F7F6] p-4">
                <summary className="cursor-pointer font-semibold text-sm">{t("item.more")}</summary>
                <div className="grid grid-cols-2 gap-3 mt-3">
                    <label className="col-span-2 text-sm font-semibold text-[#636E72]">{t("item.name")}
                        <input value={draft.name ?? ""} onChange={(e) => set({ name: e.target.value })} placeholder={t("item.namePlaceholder")} className={inputClass} />
                    </label>
                    <label className="text-sm font-semibold text-[#636E72]">{t("item.brand")}
                        <input value={draft.brand ?? ""} onChange={(e) => set({ brand: e.target.value })} placeholder={t("item.brandPlaceholder")}
                            list="brand-list" autoComplete="off" className={inputClass} />
                        <datalist id="brand-list">{brandList.map((b) => <option key={b.id} value={b.name} />)}</datalist>
                    </label>
                    <SizeField key={`${draft.id}-${draft.type ?? draft.category}`} draft={draft} set={set} />
                    <label className="col-span-2 text-sm font-semibold text-[#636E72]">{t("item.material")}
                        <select value={draft.material ?? ""} className={inputClass}
                            onChange={(e) => set(e.target.value
                                ? { material: e.target.value, warmth: draft.category === "shoes" ? draft.warmth : warmthWithMaterial(draft.type, e.target.value, draft.warmth) }
                                : { material: undefined })}>
                            <option value="">{t("item.sizeNone")}</option>
                            {MATERIALS.map((m) => <option key={m.id} value={m.id}>{m[lang]}</option>)}
                        </select>
                    </label>
                    <p className="col-span-2 text-xs text-[#636E72]">{t("item.sizeWhy")}</p>
                </div>
            </details>
        </div>
    );
}

/** The item's picture, with "Clean photo with AI" and a way back to the original. */
function PhotoBlock({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
    const { t } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ key: string; error?: boolean } | null>(null);
    // The other version of the photo (original or cleaned), so the user can switch back.
    const [other, setOther] = useState<{ photo: string; isOriginal: boolean } | null>(null);
    const [prevId, setPrevId] = useState(draft.id);
    if (draft.id !== prevId) { setPrevId(draft.id); setOther(null); setMessage(null); setBusy(false); }

    const enhance = async () => {
        if (!draft.photo) return;
        setBusy(true); setMessage(null);
        try {
            const desc = draft.category ? describe(draft as Item) : draft.color;
            const cleaned = await cleanPhoto(await dataUrlToBlob(draft.photo), desc);
            const dataUrl = await fileToDataUrl(cleaned, 640);
            setOther({ photo: draft.photo, isOriginal: true });
            setDraft({ ...draft, photo: dataUrl, photoClean: true });
            setMessage({ key: "photo.enhanced" });
        } catch (e) {
            setMessage({ key: e instanceof AiEngineError && e.status === 503 ? "photo.notOn" : "photo.failed", error: true });
        }
        setBusy(false);
    };
    const swap = () => {
        if (!other || !draft.photo) return;
        setOther({ photo: draft.photo, isOriginal: !other.isOriginal });
        setDraft({ ...draft, photo: other.photo, photoClean: !other.isOriginal });
    };
    const addPhoto = async (file?: File) => {
        if (!file) return;
        try {
            const { dataUrl, color } = await processPhoto(file);
            setDraft({ ...draft, photo: dataUrl, photoClean: false, color: draft.photo ? draft.color : color });
            setOther(null); setMessage(null);
        } catch {
            setMessage({ key: "add.photoError", error: true });
        }
        if (fileRef.current) fileRef.current.value = "";
    };

    return (
        <div className="flex gap-4 items-start">
            <div className="relative w-28 h-32 rounded-2xl overflow-hidden shrink-0 bg-[#F4F7F6]">
                {draft.photo || draft.category
                    ? <ItemVisual item={{ ...draft, category: draft.category ?? "top" }} className="w-full h-full" compact={!draft.category} />
                    : null}
                {busy && <div className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#FF7F50]" /></div>}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => addPhoto(e.target.files?.[0])} />
                {draft.photo ? (
                    <>
                        {!other && (
                            <Button variant="accent" className="w-full !min-h-11" onClick={enhance} disabled={busy}>
                                <Sparkles className="w-4 h-4" />{busy ? t("photo.enhancing") : t("photo.enhance")}
                            </Button>
                        )}
                        {other && (
                            <Button variant="outline" className="w-full !min-h-11" onClick={swap}>
                                <Undo2 className="w-4 h-4" />{other.isOriginal ? t("photo.original") : t("photo.useClean")}
                            </Button>
                        )}
                        <button type="button" onClick={() => fileRef.current?.click()} className="text-sm font-semibold text-[#636E72] underline">{t("photo.change")}</button>
                    </>
                ) : (
                    <Button variant="outline" className="w-full !min-h-11" onClick={() => fileRef.current?.click()}><Camera className="w-4 h-4" />{t("photo.add")}</Button>
                )}
                {message && <p role="status" className={`text-sm ${message.error ? "text-amber-800" : "text-emerald-700"}`}>{t(message.key)}</p>}
            </div>
        </div>
    );
}

/** Add several items in one go: pick photos, then confirm each with a couple of taps. */
export function AddItemsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { t, addItems } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const cameraRef = useRef<HTMLInputElement>(null);
    const [queue, setQueue] = useState<Draft[]>([]);
    const [index, setIndex] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const reset = () => { setQueue([]); setIndex(0); setError(null); };
    const close = () => { reset(); onClose(); };

    const onFiles = async (files: FileList | null) => {
        if (!files?.length) return;
        setBusy(true); setError(null);
        const drafts: Draft[] = [];
        for (const f of Array.from(files).slice(0, 20)) {
            try {
                const { dataUrl, color } = await processPhoto(f);
                drafts.push(blankDraft(dataUrl, color));
            } catch {
                setError(t("add.photoError"));
            }
        }
        setQueue(drafts); setIndex(0); setBusy(false);
    };

    const current = queue[index];
    const saveCurrent = () => {
        if (!current?.category) return;
        if (!addItems([current as Item])) { setError(t("common.saveError")); return; }
        if (index + 1 < queue.length) setIndex(index + 1);
        else close();
    };
    const skip = () => (index + 1 < queue.length ? setIndex(index + 1) : close());

    return (
        <Sheet open={open} onClose={close} title={queue.length > 1 ? t("add.titleN", { i: index + 1, n: queue.length }) : t("add.title")} closeLabel={t("common.close")}>
            {!current ? (
                <div className="space-y-4">
                    <p className="text-[#636E72]">{t("add.intro")}</p>
                    <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} />
                    <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
                    <div className="grid grid-cols-2 gap-3">
                        <button type="button" onClick={() => cameraRef.current?.click()} disabled={busy}
                            className="flex flex-col items-center justify-center gap-2 h-32 rounded-2xl bg-[#1A2E4C] text-white font-semibold">
                            <Camera className="w-7 h-7" /> {t("add.camera")}
                        </button>
                        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy}
                            className="flex flex-col items-center justify-center gap-2 h-32 rounded-2xl border-2 border-dashed border-[#1A2E4C]/20 font-semibold hover:border-[#1A2E4C]/50">
                            {busy ? <Loader2 className="w-7 h-7 animate-spin" /> : <ImagePlus className="w-7 h-7" />} {t("add.gallery")}
                        </button>
                    </div>
                    <p className="text-sm text-[#636E72]">{t("add.tip")}</p>
                    <Button variant="ghost" className="w-full" onClick={() => setQueue([blankDraft()])}>{t("add.noPhoto")}</Button>
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                </div>
            ) : (
                <div className="space-y-5">
                    <PhotoBlock draft={current} setDraft={(d) => setQueue(queue.map((q, i) => (i === index ? d : q)))} />
                    <p className="text-sm text-[#636E72]">{current.photo ? t("add.colorDetected") : t("add.describe")}</p>
                    <DraftForm draft={current} setDraft={(d) => setQueue(queue.map((q, i) => (i === index ? d : q)))} />
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-3 sticky bottom-0 bg-white pt-2">
                        {queue.length > 1 && <Button variant="outline" onClick={skip}>{t("add.skip")}</Button>}
                        <Button className="flex-1" onClick={saveCurrent} disabled={!current.category}>
                            {current.category ? (index + 1 < queue.length ? t("add.saveNext") : t("add.save")) : t("add.pickCategory")}
                        </Button>
                    </div>
                </div>
            )}
        </Sheet>
    );
}

export function EditItemSheet({ item, onClose }: { item: Item | null; onClose: () => void }) {
    const { t, updateItem, removeItem } = useStore();
    const [draft, setDraft] = useState<Draft | null>(item);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [prevItem, setPrevItem] = useState(item);
    if (item !== prevItem) { setPrevItem(item); setDraft(item); setConfirmDelete(false); }

    return (
        <Sheet open={!!item} onClose={onClose} title={t("edit.title")} closeLabel={t("common.close")}>
            {draft && (
                <div className="space-y-5">
                    <PhotoBlock draft={draft} setDraft={setDraft} />
                    <p className="text-sm text-[#636E72]">{t("edit.worn", { n: draft.wornDates.length })}</p>
                    <DraftForm draft={draft} setDraft={setDraft} />
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={() => {
                            if (!confirmDelete) { setConfirmDelete(true); return; }
                            removeItem(draft.id); onClose();
                        }} className={confirmDelete ? "!border-red-500 !text-red-600" : ""}>
                            <Trash2 className="w-4 h-4" /> {confirmDelete ? t("edit.confirmDelete") : t("edit.delete")}
                        </Button>
                        <Button className="flex-1" disabled={!draft.category} onClick={() => { updateItem(draft.id, draft as Item); onClose(); }}>{t("edit.save")}</Button>
                    </div>
                </div>
            )}
        </Sheet>
    );
}
