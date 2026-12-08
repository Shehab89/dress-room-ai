"use client";

// App state kept on the user's device (localStorage) until accounts exist.

import { loadCloset, saveCloset, useAccount } from "./auth";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_PROFILE, today, type Item, type Profile } from "./wardrobe";
import { dict, type Lang, type TKey } from "./i18n";
import { arabicColorFor, typeName } from "./clothing-db";
import type { PlanEvent } from "./events";
import { formatMoney, guessRegion, type Region } from "./regions";

interface Store {
    ready: boolean;
    lang: Lang;
    setLang: (l: Lang) => void;
    t: (key: TKey | string, vars?: Record<string, string | number>) => string;
    /** Display name for an item: its own name, or "Green T-shirt" / "تيشيرت أخضر". */
    label: (item: Pick<Item, "name" | "color" | "category" | "type">) => string;
    profile: Profile;
    updateProfile: (p: Partial<Profile>) => void;
    items: Item[];
    addItems: (items: Item[]) => boolean;
    updateItem: (id: string, patch: Partial<Item>) => void;
    removeItem: (id: string) => void;
    markWorn: (ids: string[]) => void;
    resetAll: () => void;
    events: PlanEvent[];
    saveEvents: (events: PlanEvent[]) => void;
    saveError: boolean;
    /** Where the user shops: chosen under Me, or guessed from the city and browser. */
    region: Region;
    /** A budget in euros, shown in the user's local money ("240 ر.س", "€60"). */
    money: (eur: number) => string;
    /** Loading the signed-in person's wardrobe from their account. */
    syncing: boolean;
}

const Ctx = createContext<Store | null>(null);

const KEYS = { profile: "dr:profile", items: "dr:items", lang: "dr:lang", events: "dr:events" };
/** Which account the wardrobe on this phone belongs to (none: not signed in yet). */
const OWNER = "dr:owner";

function read<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}

function write(key: string, value: unknown): boolean {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
    const [ready, setReady] = useState(false);
    const [lang, setLangState] = useState<Lang>("en");
    const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
    const [items, setItems] = useState<Item[]>([]);
    const [saveError, setSaveError] = useState(false);
    const [events, setEvents] = useState<PlanEvent[]>([]);

    useEffect(() => {
        const storedLang = read<Lang | null>(KEYS.lang, null);
        const browserAr = typeof navigator !== "undefined" && navigator.language.startsWith("ar");
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from device storage
        setLangState(storedLang ?? (browserAr ? "ar" : "en"));
        // Older saves used a "hijab" category and on/off flag; map them to the general headwear options.
        const stored = read<Partial<Profile> & { hijab?: boolean }>(KEYS.profile, {});
        const { hijab, ...rest } = stored;
        setProfile({ ...DEFAULT_PROFILE, ...(hijab ? { headwear: "always" as const } : {}), ...rest });
        // The demo wardrobe (ids w1…, m1…) no longer exists: drop any left on the device.
        const saved = read<Item[]>(KEYS.items, []);
        const own = saved.filter((i) => !/^[wm]\d{1,2}$/.test(i.id));
        if (own.length !== saved.length) write(KEYS.items, own);
        setItems(own.map((i) => ((i.category as string) === "hijab" ? { ...i, category: "headwear" as const } : i)));
        setEvents(read<PlanEvent[]>(KEYS.events, []));
        setReady(true);
    }, []);

    useEffect(() => {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    }, [lang]);

    const setLang = useCallback((l: Lang) => { setLangState(l); write(KEYS.lang, l); }, []);

    const t = useCallback((key: string, vars?: Record<string, string | number>) => {
        // Category names follow who the clothes are for ("Thobe / jalabiya" for men).
        const gk = key.startsWith("cat.") && profile.wear !== "all" ? `${key}.${profile.wear}` : "";
        const d = dict[lang] as Record<string, string>, en = dict.en as Record<string, string>;
        let s = (gk && (d[gk] ?? en[gk])) || d[key] || en[key] || key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
    }, [lang, profile.wear]);

    const label = useCallback((item: Pick<Item, "name" | "color" | "category" | "type">) => {
        if (item.name) return item.name;
        const kind = typeName(item.type, lang) ?? t(`cat.${item.category}`);
        const color = t(`color.${item.color}`);
        if (lang === "ar") return `${kind} ${arabicColorFor(item.type, item.color) ?? color}`;
        // "Green jumper", but keep "Green T-shirt".
        const noun = /^[A-Z][a-z]/.test(kind) ? kind.charAt(0).toLowerCase() + kind.slice(1) : kind;
        return `${color} ${noun}`;
    }, [lang, t]);

    const updateProfile = useCallback((p: Partial<Profile>) => {
        setProfile((prev) => {
            const next = { ...prev, ...p };
            setSaveError(!write(KEYS.profile, next));
            return next;
        });
    }, []);

    const persistItems = useCallback((next: Item[]) => {
        const ok = write(KEYS.items, next);
        setSaveError(!ok);
        return ok;
    }, []);

    const addItems = useCallback((newItems: Item[]) => {
        const next = [...newItems, ...items];
        const ok = persistItems(next);
        if (ok) setItems(next);
        return ok;
    }, [items, persistItems]);

    const updateItem = useCallback((id: string, patch: Partial<Item>) => {
        setItems((prev) => {
            const next = prev.map((i) => (i.id === id ? { ...i, ...patch } : i));
            persistItems(next);
            return next;
        });
    }, [persistItems]);

    const removeItem = useCallback((id: string) => {
        setItems((prev) => {
            const next = prev.filter((i) => i.id !== id);
            persistItems(next);
            return next;
        });
    }, [persistItems]);

    const markWorn = useCallback((ids: string[]) => {
        const d = today();
        setItems((prev) => {
            const next = prev.map((i) => (ids.includes(i.id) && i.wornDates[0] !== d ? { ...i, wornDates: [d, ...i.wornDates].slice(0, 60) } : i));
            persistItems(next);
            return next;
        });
    }, [persistItems]);

    const saveEvents = useCallback((next: PlanEvent[]) => {
        const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
        setEvents(sorted);
        setSaveError(!write(KEYS.events, sorted));
    }, []);

    const resetAll = useCallback(() => {
        try { Object.values(KEYS).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
        // Generated try-on pictures are kept on the device too: remove them as well.
        if (typeof caches !== "undefined") void caches.delete("dr-tryon-v1").catch(() => {});
        setProfile(DEFAULT_PROFILE);
        setItems([]);
        setEvents([]);
    }, []);

    // ---- Account sync: each signed-in person gets their own wardrobe, on any phone.
    const account = useAccount();
    const [syncedFor, setSyncedFor] = useState<string | null>(null);
    const [syncFailed, setSyncFailed] = useState(false);
    const syncing = account === undefined || (!!account && syncedFor !== account.id && !syncFailed);
    useEffect(() => {
        if (!ready || !account || syncedFor === account.id) return;
        let cancelled = false;
        (async () => {
            try {
                const remote = await loadCloset(account.id);
                if (cancelled) return;
                const owner = read<string | null>(OWNER, null);
                const localIsTheirs = owner === account.id;
                const localIsGuest = !owner;
                if (remote && (remote.items.length || (remote.profile as Partial<Profile>).onboarded)) {
                    // Their saved wardrobe wins; a guest's unsaved pieces on this phone are kept too.
                    const remoteItems = remote.items as Item[];
                    const keepLocal = localIsGuest || localIsTheirs ? items.filter((i) => !remoteItems.some((r) => r.id === i.id)) : [];
                    const nextItems = [...keepLocal, ...remoteItems];
                    // Their own photo stays on the phone it was taken on.
                    const nextProfile = { ...DEFAULT_PROFILE, ...(remote.profile as Partial<Profile>), photo: localIsTheirs ? profile.photo : undefined, facePhoto: localIsTheirs ? profile.facePhoto : undefined };
                    setProfile(nextProfile); write(KEYS.profile, nextProfile);
                    setItems(nextItems); write(KEYS.items, nextItems);
                    const nextEvents = remote.events as PlanEvent[];
                    setEvents(nextEvents); write(KEYS.events, nextEvents);
                } else if (!localIsGuest && !localIsTheirs) {
                    // Someone else's wardrobe is on this phone: start fresh for the new person.
                    setProfile(DEFAULT_PROFILE); write(KEYS.profile, DEFAULT_PROFILE);
                    setItems([]); write(KEYS.items, []);
                    setEvents([]); write(KEYS.events, []);
                }
                write(OWNER, account.id);
                setSyncedFor(account.id);
            } catch { if (!cancelled) setSyncFailed(true); /* offline: keep working on the phone, try again next time */ }
        })();
        return () => { cancelled = true; };
    }, [ready, account, syncedFor, items, profile.photo, profile.facePhoto]);

    // Save changes to the account a moment after they happen.
    useEffect(() => {
        if (!account || syncedFor !== account.id) return;
        const id = setTimeout(() => {
            const { photo: _photo, facePhoto: _face, ...shared } = profile;
            void _photo; void _face;
            saveCloset(account.id, { profile: shared, items, events }).catch(() => { /* retried on the next change */ });
        }, 1500);
        return () => clearTimeout(id);
    }, [account, syncedFor, profile, items, events]);

    // Signed out: clear this phone so the next person starts with their own wardrobe.
    const [prevAccount, setPrevAccount] = useState<typeof account>(undefined);
    if (account !== prevAccount) {
        setPrevAccount(account);
        if (prevAccount && account === null) {
            try { [KEYS.profile, KEYS.items, KEYS.events, OWNER].forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
            if (typeof caches !== "undefined") void caches.delete("dr-tryon-v1").catch(() => {});
            setProfile(DEFAULT_PROFILE); setItems([]); setEvents([]); setSyncedFor(null);
        }
    }

    const region = useMemo<Region>(
        () => profile.region ?? guessRegion(profile.city?.name, typeof navigator !== "undefined" ? navigator.language : undefined),
        [profile.region, profile.city?.name],
    );
    const money = useCallback((eur: number) => formatMoney(eur, region, lang), [region, lang]);

    const value = useMemo<Store>(() => ({
        ready, lang, setLang, t, label, profile, updateProfile, items, addItems, updateItem, removeItem, markWorn, resetAll, saveError, events, saveEvents, region, money, syncing,
    }), [ready, lang, setLang, t, label, profile, updateProfile, items, addItems, updateItem, removeItem, markWorn, resetAll, saveError, events, saveEvents, region, money, syncing]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
    const s = useContext(Ctx);
    if (!s) throw new Error("useStore must be used inside StoreProvider");
    return s;
}
