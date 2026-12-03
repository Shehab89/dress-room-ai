"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { AuthShell, FormMessage, PasswordField, SubmitButton, TextField } from "@/components/auth-ui";
import { AuthError, accountsEnabled, signUp } from "@/lib/auth";
import { useStore } from "@/lib/store";

export default function SignUpPage() {
    const { t, profile, updateProfile } = useStore();
    const router = useRouter();
    const [name, setName] = useState(profile.name);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [agree, setAgree] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 8) { setError("auth.err.weak"); return; }
        if (!agree) { setError("auth.err.agree"); return; }
        setBusy(true); setError(null);
        try {
            const mustConfirm = await signUp(name, email, password);
            if (name.trim() && !profile.name) updateProfile({ name: name.trim() });
            if (mustConfirm) setSentTo(email.trim());
            else router.push(profile.onboarded ? "/today" : "/start");
        } catch (err) {
            setError(`auth.err.${err instanceof AuthError ? err.code : "generic"}`);
        }
        setBusy(false);
    };

    if (sentTo) {
        return (
            <AuthShell title={t("auth.checkTitle")}>
                <div className="text-center space-y-4">
                    <MailCheck className="w-14 h-14 mx-auto text-[#FF7F50]" />
                    <p className="text-[#636E72]">{t("auth.checkBody", { email: sentTo })}</p>
                    <Link href="/signin" className="inline-block font-semibold text-[#FF7F50]">{t("auth.signIn")}</Link>
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell title={t("auth.signUpTitle")} subtitle={t("auth.signUpSub")}
            footer={<>{t("auth.haveAccount")} <Link href="/signin" className="font-semibold text-[#FF7F50]">{t("auth.signIn")}</Link></>}>
            <form onSubmit={submit} className="space-y-4">
                {!accountsEnabled && <FormMessage error>{t("auth.err.not-configured")}</FormMessage>}
                {error && <FormMessage error>{t(error)}</FormMessage>}
                <TextField label={t("auth.name")} autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
                <TextField label={t("auth.email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <div>
                    <PasswordField label={t("auth.password")} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                    <p className="text-xs text-[#636E72] mt-1">{t("auth.passwordHint")}</p>
                </div>
                <label className="flex items-start gap-3 text-sm text-[#636E72]">
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 w-4 h-4 accent-[#1A2E4C]" />
                    <span>{t("auth.agree")} <Link href="/privacy" className="underline font-semibold">{t("footer.privacy")}</Link></span>
                </label>
                <SubmitButton busy={busy}>{t("auth.create")}</SubmitButton>
            </form>
        </AuthShell>
    );
}
