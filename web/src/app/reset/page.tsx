"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell, FormMessage, PasswordField, SubmitButton } from "@/components/auth-ui";
import { AuthError, setNewPassword, useAccount } from "@/lib/auth";
import { useStore } from "@/lib/store";

/** Opened from the reset email: the link signs the user in, then they pick a new password. */
export default function ResetPage() {
    const { t } = useStore();
    const router = useRouter();
    const account = useAccount();
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 8) { setError("auth.err.weak"); return; }
        setBusy(true); setError(null);
        try { await setNewPassword(password); router.push("/today"); }
        catch (err) { setError(`auth.err.${err instanceof AuthError ? err.code : "generic"}`); setBusy(false); }
    };

    return (
        <AuthShell title={t("auth.resetTitle")}>
            <form onSubmit={submit} className="space-y-4">
                {account === null && <FormMessage error>{t("auth.err.link")}</FormMessage>}
                {error && <FormMessage error>{t(error)}</FormMessage>}
                <PasswordField label={t("auth.newPassword")} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                <SubmitButton busy={busy}>{t("auth.savePassword")}</SubmitButton>
            </form>
        </AuthShell>
    );
}
