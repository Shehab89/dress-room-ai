"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthShell, FormMessage, SubmitButton, TextField } from "@/components/auth-ui";
import { AuthError, sendReset } from "@/lib/auth";
import { useStore } from "@/lib/store";

export default function ForgotPage() {
    const { t } = useStore();
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sent, setSent] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true); setError(null);
        try { await sendReset(email); setSent(true); } catch (err) { setError(`auth.err.${err instanceof AuthError ? err.code : "generic"}`); }
        setBusy(false);
    };

    return (
        <AuthShell title={t("auth.forgotTitle")} subtitle={t("auth.forgotSub")}
            footer={<Link href="/signin" className="font-semibold text-[#FF7F50]">{t("auth.backToSignIn")}</Link>}>
            <form onSubmit={submit} className="space-y-4">
                {sent && <FormMessage>{t("auth.resetSent", { email: email.trim() })}</FormMessage>}
                {error && <FormMessage error>{t(error)}</FormMessage>}
                <TextField label={t("auth.email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <SubmitButton busy={busy}>{t("auth.sendLink")}</SubmitButton>
            </form>
        </AuthShell>
    );
}
