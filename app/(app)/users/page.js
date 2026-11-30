"use client";

import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import api from "@/lib/api";
import { LOGIN_ENABLED } from "@/lib/config";
import { useFetch } from "@/lib/useFetch";

function UserDialog({ open, onOpenChange, user, isSelf, onSaved }) {
    const initial = {
        name: user?.name || "",
        email: user?.email || "",
        password: "",
        role: user?.role || "admin",
        isActive: user ? String(user.isActive) : "true",
    };

    async function save({ password, isActive, role, ...values }) {
        const body = { ...values };
        if (password) body.password = password;
        if (!isSelf) body.role = role;
        if (user && !isSelf) body.isActive = isActive === "true";
        if (user) await api.patch(`/users/${user.id}`, body);
        else await api.post("/users", body);
        onSaved();
    }

    return (
        <FormDialog open={open} onOpenChange={onOpenChange} title={user ? "Edit user" : "New user"} submitLabel={user ? "Save changes" : "Create user"} initial={initial} onSubmit={save}>
            {({ values, set }) => (
                <>
                    <Field id="user-name" label="Name"><Input id="user-name" required maxLength={80} value={values.name} onChange={set("name")} /></Field>
                    <Field id="user-email" label="Email"><Input id="user-email" type="email" required autoComplete="off" value={values.email} onChange={set("email")} /></Field>
                    {LOGIN_ENABLED && <Field id="user-password" label={user ? "New password" : "Password"} hint={user ? "Leave blank to keep the current password." : "At least 6 characters."}>
                        <Input id="user-password" type="password" autoComplete="new-password" required={!user} minLength={6} value={values.password} onChange={set("password")} />
                    </Field>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {LOGIN_ENABLED && <Field id="user-role" label="Role">
                            <Select id="user-role" disabled={isSelf} value={values.role} onChange={set("role")}>
                                <option value="admin">Admin</option>
                                <option value="superadmin">Superadmin</option>
                            </Select>
                        </Field>}
                        {user && (
                            <Field id="user-active" label="Account">
                                <Select id="user-active" disabled={isSelf} value={values.isActive} onChange={set("isActive")}>
                                    <option value="true">Active</option>
                                    <option value="false">Inactive</option>
                                </Select>
                            </Field>
                        )}
                    </div>
                </>
            )}
        </FormDialog>
    );
}

function UsersTable() {
    const { user: me } = useAuth();
    const { data, error, loading, reload } = useFetch("/users");
    const [dialog, setDialog] = useState({ open: false, user: null });
    const [removal, setRemoval] = useState({ open: false, user: null });

    if (loading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <div className="mb-4 flex justify-end"><Button size="sm" onClick={() => setDialog({ open: true, user: null })}><FiPlus />Add user</Button></div>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-zinc-200 text-xs text-zinc-500">
                        <tr>{["Name", "Email", ...(LOGIN_ENABLED ? ["Role"] : []), "Status"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}<th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {data.users.map((u) => (
                            <tr key={u.id}>
                                <td className="px-4 py-3 font-medium text-zinc-900">{u.name}{u.id === me.id && <span className="font-normal text-zinc-500"> {LOGIN_ENABLED ? "(you)" : "(default)"}</span>}</td>
                                <td className="px-4 py-3 text-zinc-600">{u.email}</td>
                                {LOGIN_ENABLED && <td className="px-4 py-3 text-zinc-600 capitalize">{u.role}</td>}
                                <td className="px-4 py-3"><Badge className={u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"}>{u.isActive ? "Active" : "Inactive"}</Badge></td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <Button variant="ghost" size="sm" aria-label={`Edit ${u.name}`} onClick={() => setDialog({ open: true, user: u })}>Edit</Button>
                                    {u.id !== me.id && <Button variant="ghost" size="sm" className="text-red-700" aria-label={`Delete ${u.name}`} onClick={() => setRemoval({ open: true, user: u })}>Delete</Button>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <UserDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} user={dialog.user} isSelf={dialog.user?.id === me.id} onSaved={() => { toast.success(dialog.user ? "User updated." : "User created."); reload(); }} />
            <ConfirmDialog
                open={removal.open}
                onOpenChange={(open) => setRemoval((r) => ({ ...r, open }))}
                title="Delete this user?"
                description={`${removal.user?.name} ${LOGIN_ENABLED ? "will lose access. Projects they own move to you," : "will be removed. Projects they own move to the default user,"} and their tasks become unassigned.`}
                onConfirm={async () => { await api.delete(`/users/${removal.user.id}`); toast.success("User deleted."); reload(); }}
            />
        </>
    );
}

export default function UsersPage() {
    const { user, loading } = useAuth();
    return (
        <AppShell title="Users">
            {loading ? <LoadingState /> : user?.role === "superadmin" ? <UsersTable /> : <EmptyState title="Superadmins only">You do not have access to user management.</EmptyState>}
        </AppShell>
    );
}
