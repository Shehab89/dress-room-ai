"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Link2, Loader2, Sparkles, Trash2, Undo2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { REGION_INFO } from "@/lib/regions";
import { AiEngineError, analyzeItem, cleanPhoto, productFromLink } from "@/lib/ai-engine";
import { applyAnalysis, toItem, type Draft } from "@/lib/item-ai";
import { dataUrlToBlob, fileToDataUrl } from "@/lib/images";
import { describe } from "@/lib/stylist";
import { DETAIL_KEYS, detailName, detailOf, detailOptions, idealFit, setDetail } from "@/lib/details";
import { brandsFor, material, MATERIALS, PATTERNS, SIZE_SYSTEMS, sizeSystemsFor, typeDefaults, typesFor, warmthWithMaterial } from "@/lib/clothing-db";
import {
    CATEGORIES, COLORS, defaultsFor, newId, processPhoto, today,
    type Item, type Level,
} from "@/lib/wardrobe";
import { ItemVisual } from "./item-visual";
import { Button, Chip, Sheet } from "./ui-kit";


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

/** What it cost, typed in local money and kept in euros, for "cost per wear". */
function PriceField({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
    const { t, lang, region } = useStore();
    const info = REGION_INFO[region];
    const shown = draft.price !== undefined ? Math.round(draft.price * info.perEuro) : "";
    return (
        <label className="text-sm font-semibold text-[#636E72]">{t("item.price", { currency: info.symbol[lang] })}
            <input type="number" inputMode="decimal" min={0} value={shown} placeholder="0"
                onChange={(e) => set({ price: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)) / info.perEuro })} className={inputClass} />
        </label>
    );
}

/** Fit, rise, length, neckline, sleeve, heel and wash: only the ones that apply to this piece. */
function DetailFields({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
    const { t, lang, profile } = useStore();
    if (!draft.category) return null;
    const options = detailOptions(draft.category, draft.type);
    const ideal = idealFit({ category: draft.category, type: draft.type }, profile);
    const item = { ...draft, category: draft.category };
    return (
        <>
            {DETAIL_KEYS.filter((k) => options[k]).map((k) => {
                const current = detailOf(item, k);
                return (
                    <Field key={k} label={t(`detail.${k}`)}>
                        <div className="flex flex-wrap gap-2">
                            {options[k]!.map((v) => (
                                <Chip key={v} selected={current === v} className="!min-h-10 text-sm"
                                    onClick={() => set(setDetail(item, k, current === v ? undefined : v))}>
                                    {detailName(k, v, lang)}{k === "fit" && v === ideal ? " ✓" : ""}
                                </Chip>
                            ))}
                        </div>
                        {k === "fit" && ideal && <p className="text-xs text-[#636E72]">{t("detail.idealHint", { fit: detailName("fit", ideal, lang) })}</p>}
                    </Field>
                );
            })}
        </>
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
    const detailOpts = detailOptions(draft.category, draft.type);
    const showSleeves = (draft.category === "top" || draft.category === "dress" || draft.category === "outer") && !detailOpts.sleeve;
    const showLength = (draft.category === "bottom" || draft.category === "dress") && !detailOpts.length;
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

            <DetailFields draft={draft} set={set} />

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
                    <PriceField draft={draft} set={set} />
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

/** Clean, white-background version of a photo, as a data URL small enough for storage. */
async function makeCleanPhoto(photo: string, d: Draft): Promise<string> {
    const desc = d.category ? describe(d as Item) : d.color;
    return fileToDataUrl(await cleanPhoto(await dataUrlToBlob(photo), desc), 640);
}

const isOff = (e: unknown) => e instanceof AiEngineError && e.status === 503;

/** The item's picture, with "Clean photo with AI" and a way back to the original. */
function PhotoBlock({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
    const { t } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ key: string; error?: boolean } | null>(null);
    const [prevId, setPrevId] = useState(draft.id);
    if (draft.id !== prevId) { setPrevId(draft.id); setMessage(null); setBusy(false); }
    const working = busy || !!draft.cleaning;

    const enhance = async () => {
        if (!draft.photo) return;
        setBusy(true); setMessage(null);
        try {
            const clean = await makeCleanPhoto(draft.photo, draft);
            setDraft({ ...draft, photo: clean, altPhoto: draft.photo, photoClean: true });
            setMessage({ key: "photo.enhanced" });
        } catch (e) {
            setMessage({ key: isOff(e) ? "photo.notOn" : "photo.failed", error: true });
        }
        setBusy(false);
    };
    const swap = () => {
        if (!draft.altPhoto || !draft.photo) return;
        setDraft({ ...draft, photo: draft.altPhoto, altPhoto: draft.photo, photoClean: !draft.photoClean });
    };
    const addPhoto = async (file?: File) => {
        if (!file) return;
        try {
            const { dataUrl, color } = await processPhoto(file);
            setDraft({ ...draft, photo: dataUrl, altPhoto: undefined, photoClean: false, color: draft.photo ? draft.color : color });
            setMessage(null);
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
                {working && <div className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-7 h-7 animate-spin text-[#FF7F50]" /></div>}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
                <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => addPhoto(e.target.files?.[0])} />
                {draft.photo ? (
                    <>
                        {draft.cleaning ? (
                            <p className="text-sm font-semibold text-[#636E72] flex items-center gap-2 min-h-11"><Sparkles className="w-4 h-4 text-[#FF7F50]" />{t("photo.enhancing")}</p>
                        ) : draft.altPhoto ? (
                            <Button variant="outline" className="w-full !min-h-11" onClick={swap}>
                                <Undo2 className="w-4 h-4" />{draft.photoClean ? t("photo.original") : t("photo.useClean")}
                            </Button>
                        ) : (
                            <Button variant="accent" className="w-full !min-h-11" onClick={enhance} disabled={busy}>
                                <Sparkles className="w-4 h-4" />{busy ? t("photo.enhancing") : t("photo.enhance")}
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

function AiStatus({ draft }: { draft: Draft }) {
    const { t, lang } = useStore();
    if (!draft.ai) return <p className="text-sm text-[#636E72]">{draft.photo ? t("add.colorDetected") : t("add.describe")}</p>;
    const tone = draft.ai === "filled" ? "bg-emerald-50 text-emerald-800" : draft.ai === "reading" ? "bg-[#FF7F50]/10 text-[#1A2E4C]" : "bg-amber-50 text-amber-900";
    // What the AI found that sits in the folded "more details" section.
    const found = draft.ai === "filled" ? [draft.brand, draft.size, material(draft.material)?.[lang]].filter(Boolean).join(" · ") : "";
    return (
        <div role="status" className={`text-sm font-semibold rounded-2xl p-3 ${tone}`}>
            <p className="flex items-center gap-2">
                {draft.ai === "reading" ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0" />}
                {t(`ai.${draft.ai}`)}
            </p>
            {found && <p className="mt-1 ps-6 font-normal">{found}</p>}
        </div>
    );
}

/** Add several items in one go: pick photos, AI fills in each one, the user checks and saves. */
export function AddItemsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { t, lang, addItems } = useStore();
    const fileRef = useRef<HTMLInputElement>(null);
    const cameraRef = useRef<HTMLInputElement>(null);
    const [queue, setQueue] = useState<Draft[]>([]);
    const [index, setIndex] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // Bumped when the sheet resets, so late AI answers for old photos are ignored.
    const run = useRef(0);

    const reset = () => { run.current++; setQueue([]); setIndex(0); setError(null); };
    const close = () => { reset(); onClose(); };

    const update = (id: string, patch: (d: Draft) => Draft) => setQueue((q) => q.map((d) => (d.id === id ? patch(d) : d)));

    /** Read each photo, fill in the details, then make the clean photo, one item at a time. */
    const runAi = async (drafts: Draft[], token: number) => {
        for (const d of drafts) {
            if (run.current !== token || !d.photo) return;
            let filled = d;
            try {
                const r = await analyzeItem(await dataUrlToBlob(d.photo), lang);
                if (run.current !== token) return;
                filled = applyAnalysis(d, r);
                update(d.id, (cur) => applyAnalysis(cur, r));
                if (!r.is_clothing) continue;
            } catch (e) {
                if (isOff(e)) {
                    // Not configured on the server: no point trying the rest.
                    setQueue((q) => q.map((x) => (x.ai === "reading" ? { ...x, ai: "off" } : x)));
                    return;
                }
                update(d.id, (cur) => ({ ...cur, ai: "failed" }));
            }
            if (run.current !== token) return;
            update(d.id, (cur) => ({ ...cur, cleaning: true }));
            try {
                const clean = await makeCleanPhoto(d.photo, filled);
                update(d.id, (cur) => (cur.photo === d.photo ? { ...cur, photo: clean, altPhoto: d.photo, photoClean: true, cleaning: false } : { ...cur, cleaning: false }));
            } catch {
                // Keep the user's own photo; they can retry with the button.
                update(d.id, (cur) => ({ ...cur, cleaning: false }));
            }
        }
    };

    const onFiles = async (files: FileList | null) => {
        if (!files?.length) return;
        setBusy(true); setError(null);
        const drafts: Draft[] = [];
        for (const f of Array.from(files).slice(0, 20)) {
            try {
                const { dataUrl, color } = await processPhoto(f);
                drafts.push({ ...blankDraft(dataUrl, color), ai: "reading" });
            } catch {
                setError(t("add.photoError"));
            }
        }
        const token = ++run.current;
        setQueue(drafts); setIndex(0); setBusy(false);
        void runAi(drafts, token);
    };

    // Quick entry: paste the link of something bought online; its store photo, name
    // and brand fill the draft, then the AI reads it like any photo.
    const [link, setLink] = useState("");
    const onLink = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!link.trim()) return;
        setBusy(true); setError(null);
        try {
            const p = await productFromLink(link.trim());
            const { dataUrl, color } = await processPhoto(await dataUrlToBlob(p.image));
            const d: Draft = { ...blankDraft(dataUrl, color), name: p.title ?? undefined, brand: p.brand ?? undefined, ai: "reading" };
            const token = ++run.current;
            setQueue([d]); setIndex(0); setLink("");
            void runAi([d], token);
        } catch (err) {
            setError(err instanceof AiEngineError && lang === "en" ? err.message : t("add.linkError"));
        }
        setBusy(false);
    };

    const current = queue[index];
    const saveCurrent = () => {
        if (!current?.category) return;
        if (!addItems([toItem(current)])) { setError(t("common.saveError")); return; }
        if (index + 1 < queue.length) setIndex(index + 1);
        else close();
    };
    const skip = () => (index + 1 < queue.length ? setIndex(index + 1) : close());
    const setCurrent = (d: Draft) => update(d.id, () => d);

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
                    <form onSubmit={onLink} className="space-y-2">
                        <label htmlFor="product-link" className="flex items-center gap-2 text-sm font-semibold"><Link2 className="w-4 h-4 text-[#FF7F50]" />{t("add.fromLink")}</label>
                        <div className="flex gap-2">
                            <input id="product-link" type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…"
                                className="flex-1 min-w-0 min-h-12 px-4 rounded-xl bg-[#F4F7F6] border border-transparent focus:border-[#1A2E4C]/30 focus:bg-white outline-none" dir="ltr" />
                            <Button type="submit" variant="outline" disabled={busy || !link.trim()}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : t("add.linkGo")}</Button>
                        </div>
                        <p className="text-xs text-[#636E72]">{t("add.linkHint")}</p>
                    </form>
                    <Button variant="ghost" className="w-full" onClick={() => setQueue([blankDraft()])}>{t("add.noPhoto")}</Button>
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                </div>
            ) : (
                <div className="space-y-5">
                    <PhotoBlock draft={current} setDraft={setCurrent} />
                    <AiStatus draft={current} />
                    <DraftForm key={`${current.id}-${current.ai ?? ""}`} draft={current} setDraft={setCurrent} />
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
                        <Button className="flex-1" disabled={!draft.category} onClick={() => { updateItem(draft.id, toItem(draft)); onClose(); }}>{t("edit.save")}</Button>
                    </div>
                </div>
            )}
        </Sheet>
    );
}
