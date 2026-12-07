"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell, FormMessage, PasswordField, SubmitButton, TextField } from "@/components/auth-ui";
import { AuthError, accountsEnabled, signIn } from "@/lib/auth";
import { useStore } from "@/lib/store";

export default function SignInPage() {
    const { t, profile } = useStore();
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true); setError(null);
        try {
            await signIn(email, password);
            router.push("/today"); // the app loads their wardrobe, then sends new people to set-up
        } catch (err) {
            setError(`auth.err.${err instanceof AuthError ? err.code : "generic"}`);
            setBusy(false);
        }
    };

    return (
        <AuthShell title={t("auth.signInTitle")} subtitle={t("auth.signInSub")}
            footer={<>{t("auth.noAccount")} <Link href="/signup" className="font-semibold text-[#FF7F50]">{t("auth.signUp")}</Link></>}>
            <form onSubmit={submit} className="space-y-4">
                {!accountsEnabled && <FormMessage error>{t("auth.err.not-configured")}</FormMessage>}
                {error && <FormMessage error>{t(error)}</FormMessage>}
                <TextField label={t("auth.email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <PasswordField label={t("auth.password")} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <div className="text-end -mt-1">
                    <Link href="/forgot" className="text-sm font-semibold text-[#636E72] hover:text-[#1A2E4C]">{t("auth.forgot")}</Link>
                </div>
                <SubmitButton busy={busy}>{t("auth.signIn")}</SubmitButton>
                <Link href={profile.onboarded ? "/today" : "/start"} className="block text-center text-sm text-[#636E72] hover:text-[#1A2E4C]">{t("auth.guest")}</Link>
            </form>
        </AuthShell>
    );
}
