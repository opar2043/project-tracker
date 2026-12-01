"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Field from "@/components/Field";
import { APP_NAME, LogoFull } from "@/components/shared/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
            const { data } = await api.post("/auth/login", { email, password });
            router.replace(data.user.mustChangePassword ? "/change-password" : "/dashboard");
        } catch (err) {
            setError(errorMessage(err, "Could not reach the server. Please try again."));
            setBusy(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-canvas p-4">
            <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-8">
                <div className="flex justify-center"><LogoFull /></div>
                <h1 className="mt-6 text-center text-lg font-semibold text-foreground">Sign in to {APP_NAME}</h1>
                <form onSubmit={submit} className="mt-6 space-y-4">
                    <Field id="email" label="Email"><Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                    <Field id="password" label="Password"><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
                    {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
                    <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
                </form>
            </div>
        </main>
    );
}
