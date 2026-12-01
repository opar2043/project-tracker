"use client";

import { useState } from "react";
import Field from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { PASSWORD_MIN } from "@/lib/domain";
import { errorMessage } from "@/lib/format";

const EMPTY = { currentPassword: "", newPassword: "", repeat: "" };

export default function PasswordForm({ onDone }) {
    const [values, setValues] = useState(EMPTY);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

    async function submit(event) {
        event.preventDefault();
        if (values.newPassword !== values.repeat) return setError("The new passwords do not match.");
        setBusy(true);
        setError("");
        try {
            await api.post("/auth/change-password", { currentPassword: values.currentPassword, newPassword: values.newPassword });
            setValues(EMPTY);
            onDone();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field id="current-password" label="Current password"><Input id="current-password" type="password" autoComplete="current-password" required value={values.currentPassword} onChange={set("currentPassword")} /></Field>
            <Field id="new-password" label="New password" hint={`At least ${PASSWORD_MIN} characters.`}><Input id="new-password" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} value={values.newPassword} onChange={set("newPassword")} /></Field>
            <Field id="repeat-password" label="Repeat new password"><Input id="repeat-password" type="password" autoComplete="new-password" required value={values.repeat} onChange={set("repeat")} /></Field>
            {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Change password"}</Button>
        </form>
    );
}
