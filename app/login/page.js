"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiCheckSquare } from "react-icons/fi";
import Field from "@/components/Field";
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
            await api.post("/auth/login", { email, password });
            router.replace("/dashboard");
        } catch (err) {
            setError(errorMessage(err, "Could not reach the server. Please try again."));
            setBusy(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6">
                <span className="flex size-10 items-center justify-center rounded-lg bg-indigo-600 text-xl text-white"><FiCheckSquare /></span>
                <h1 className="mt-4 text-lg font-semibold tracking-tight text-zinc-950">Sign in to {process.env.NEXT_PUBLIC_APP_NAME || "Project Tracker"}</h1>
                <form onSubmit={submit} className="mt-6 space-y-4">
                    <Field id="email" label="Email"><Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                    <Field id="password" label="Password"><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
                    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                    <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
                </form>
            </div>
        </main>
    );
}
