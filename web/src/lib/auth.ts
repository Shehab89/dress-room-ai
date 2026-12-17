"use client";

// Accounts: email + password through Supabase Auth. The wardrobe itself still
// lives on the phone; the account is who you are across devices.

import { useEffect, useState } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";

export const accountsEnabled = !!(URL && KEY);

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
    if (!accountsEnabled) throw new AuthError("not-configured");
    client ??= createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    return client;
}

export class AuthError extends Error {
    /** A translation key suffix under "auth.err.". */
    constructor(public code: string) { super(code); }
}

export interface Account { id: string; email: string; name: string }

const toAccount = (u: User | null | undefined): Account | null =>
    u ? { id: u.id, email: u.email ?? "", name: (u.user_metadata?.name as string | undefined) ?? "" } : null;

// Map Supabase messages to our own short, translated ones.
function fail(e: { message?: string; code?: string; status?: number } | null): never {
    const m = (e?.code ?? e?.message ?? "").toLowerCase();
    if (m.includes("invalid_credentials") || m.includes("invalid login")) throw new AuthError("wrong");
    if (m.includes("email_not_confirmed") || m.includes("not confirmed")) throw new AuthError("unconfirmed");
    if (m.includes("user_already_exists") || m.includes("already registered")) throw new AuthError("exists");
    if (m.includes("weak_password") || m.includes("password should")) throw new AuthError("weak");
    if (m.includes("email_address_invalid") || m.includes("invalid format") || m.includes("validate email")) throw new AuthError("email");
    if (m.includes("rate") || e?.status === 429) throw new AuthError("rate");
    throw new AuthError("generic");
}

const home = () => (typeof window === "undefined" ? undefined : `${window.location.origin}/today/`);

/** Returns true when the user must confirm their email before signing in. */
export async function signUp(name: string, email: string, password: string): Promise<boolean> {
    const { data, error } = await sb().auth.signUp({
        email: email.trim(), password,
        options: { data: { name: name.trim() }, emailRedirectTo: home() },
    });
    if (error) fail(error);
    // Supabase hides "already registered" behind an empty identities list.
    if (data.user && data.user.identities?.length === 0) throw new AuthError("exists");
    return !data.session;
}

export async function signIn(email: string, password: string): Promise<Account> {
    const { data, error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
    if (error) fail(error);
    return toAccount(data.user)!;
}

export async function signOut() {
    if (accountsEnabled) await sb().auth.signOut();
}

export async function sendReset(email: string) {
    const { error } = await sb().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/reset/`,
    });
    if (error) fail(error);
}

export async function setNewPassword(password: string) {
    const { error } = await sb().auth.updateUser({ password });
    if (error) fail(error);
}

/** The signed-in account, kept up to date. `undefined` while loading. */
export function useAccount(): Account | null | undefined {
    const [account, setAccount] = useState<Account | null | undefined>(accountsEnabled ? undefined : null);
    useEffect(() => {
        if (!accountsEnabled) return;
        const auth = sb().auth;
        auth.getSession().then(({ data }) => setAccount(toAccount(data.session?.user)));
        const { data } = auth.onAuthStateChange((_e, session) => setAccount(toAccount(session?.user)));
        return () => data.subscription.unsubscribe();
    }, []);
    return account;
}

/**
 * Join the launch waitlist (or the Premium waitlist). Anyone can add an email;
 * nobody can read the list through the public API. Joining twice is fine.
 */
export async function joinWaitlist(email: string, interest: "waitlist" | "premium", region: string, lang: "en" | "ar"): Promise<void> {
    const { error } = await sb().from("waitlist").insert({ email: email.trim().toLowerCase(), interest, region, lang });
    if (!error || error.code === "23505") return;
    if (error.code === "23514") throw new AuthError("email");
    throw new AuthError("generic");
}

/** Take an email off the waitlist (GDPR: easy to leave). */
export async function leaveWaitlist(email: string): Promise<void> {
    const { error } = await sb().rpc("waitlist_unsubscribe", { p_email: email.trim().toLowerCase() });
    if (error) throw new AuthError("generic");
}

/**
 * Erase the signed-in account for good (GDPR right to erasure): the login,
 * wardrobe, AI picture count, survey answers and any waitlist entry.
 */
export async function deleteAccount(): Promise<void> {
    const { error } = await sb().rpc("delete_my_account");
    if (error) throw new AuthError("generic");
    await sb().auth.signOut({ scope: "local" });
}

// ---- Wardrobe saved to the account ------------------------------------------
// Signed-in users keep their profile, clothes and plans in their account, so each
// friend has their own wardrobe on any phone. Their own body photo is never uploaded.

export interface Closet { profile: Record<string, unknown>; items: unknown[]; events: unknown[] }

export async function loadCloset(userId: string): Promise<Closet | null> {
    const { data, error } = await sb().from("closets").select("profile, items, events").eq("user_id", userId).maybeSingle();
    if (error) throw new AuthError("generic");
    return data as Closet | null;
}

export async function saveCloset(userId: string, closet: Closet): Promise<void> {
    const { error } = await sb().from("closets").upsert({ user_id: userId, ...closet, updated_at: new Date().toISOString() });
    if (error) throw new AuthError("generic");
}

// ---- Tester survey ----------------------------------------------------------
// Anyone can send answers (signed in or not); only admins can read them.

export interface FeedbackAnswers {
    overall?: number; tryon_quality?: number; tryon_speed?: number; face_match?: number;
    outfits?: number; store_tryon?: number; ease?: number; nps?: number;
    would_pay?: "yes" | "maybe" | "no"; price?: string; best?: string; improve?: string; contact?: string;
}
export interface FeedbackRow extends FeedbackAnswers { id: number; created_at: string; lang: string | null; device: string | null }

export async function sendFeedback(answers: FeedbackAnswers, lang: "en" | "ar", device: string): Promise<void> {
    const { data } = await sb().auth.getSession();
    const { error } = await sb().from("feedback").insert({ ...answers, lang, device, user_id: data.session?.user.id ?? null });
    if (error) throw new AuthError("generic");
}

/** null when the signed-in user is not an admin. */
export async function loadFeedback(): Promise<FeedbackRow[] | null> {
    const { data: admin } = await sb().from("admins").select("user_id").maybeSingle();
    if (!admin) return null;
    const { data, error } = await sb().from("feedback").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) throw new AuthError("generic");
    return data as FeedbackRow[];
}

// ---- AI picture credit (limited while testing) --------------------------------

/** The signed-in user's token, sent to the AI engine so it can count their pictures. */
export async function accessToken(): Promise<string | null> {
    if (!accountsEnabled) return null;
    const { data } = await sb().auth.getSession();
    return data.session?.access_token ?? null;
}

/** AI pictures left: -1 unlimited, null when unknown (signed out or offline). */
export async function aiCreditsLeft(): Promise<number | null> {
    if (!accountsEnabled || !(await accessToken())) return null;
    const { data, error } = await sb().rpc("ai_credits_left");
    return error || typeof data !== "number" ? null : data;
}
