"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import Field from "@/components/Field";
import PasswordForm from "@/components/PasswordForm";
import PageHeader from "@/components/shared/PageHeader";
import { ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { LOGIN_ENABLED } from "@/lib/config";
import { errorMessage } from "@/lib/format";

function DetailsForm({ user, onSaved }) {
    const [values, setValues] = useState({ name: user.name, designation: user.designation, department: user.department });
    const [busy, setBusy] = useState(false);
    const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        try {
            const { data } = await api.patch("/profile", values);
            onSaved(data.user);
            toast.success("Profile updated.");
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field id="profile-name" label="Name"><Input id="profile-name" required maxLength={80} value={values.name} onChange={set("name")} /></Field>
            <Field id="profile-email" label="Email" hint="Ask an Admin to change your email."><Input id="profile-email" value={user.email} disabled /></Field>
            <Field id="profile-designation" label="Designation"><Input id="profile-designation" maxLength={80} value={values.designation} onChange={set("designation")} /></Field>
            <Field id="profile-department" label="Department"><Input id="profile-department" maxLength={80} value={values.department} onChange={set("department")} /></Field>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
        </form>
    );
}

export default function ProfilePage() {
    const { user, setUser } = useAuth();
    if (!user) return <ListSkeleton />;
    const card = "rounded-xl border border-border bg-surface p-5";
    return (
        <>
            <PageHeader title="Profile" />
            <div className="grid items-start gap-5 lg:grid-cols-2">
                <section className={card}><h2 className="mb-4 text-base font-medium text-foreground">Details</h2><DetailsForm user={user} onSaved={setUser} /></section>
                {LOGIN_ENABLED && <section className={card}><h2 className="mb-4 text-base font-medium text-foreground">Password</h2><PasswordForm onDone={() => toast.success("Password changed. Other devices were signed out.")} /></section>}
            </div>
        </>
    );
}
