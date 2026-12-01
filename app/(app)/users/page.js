"use client";

import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { UserAvatar } from "@/components/shared/Avatars";
import DataTable from "@/components/shared/DataTable";
import PageHeader from "@/components/shared/PageHeader";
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

    if (loading) return <ListSkeleton />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader title="Users" description={LOGIN_ENABLED ? "Accounts and access." : "People you can add to projects and assign tasks to."}><Button onClick={() => setDialog({ open: true, user: null })}><LuPlus aria-hidden />Add user</Button></PageHeader>
            <DataTable
                label="Users"
                rows={data.users}
                columns={[
                    { key: "name", header: "Name", cell: (u) => <span className="flex items-center gap-3 font-medium whitespace-nowrap"><UserAvatar name={u.name} />{u.name}{u.id === me?.id && <span className="font-normal text-muted-foreground">{LOGIN_ENABLED ? "(you)" : "(default)"}</span>}</span> },
                    { key: "email", header: "Email", className: "text-muted-foreground" },
                    ...(LOGIN_ENABLED ? [{ key: "role", header: "Role", className: "capitalize" }] : []),
                    { key: "isActive", header: "Status", cell: (u) => <Badge tone={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge> },
                    {
                        key: "actions", header: "Actions", srHeader: true, className: "text-right whitespace-nowrap",
                        cell: (u) => (
                            <>
                                <Button variant="ghost" size="sm" aria-label={`Edit ${u.name}`} onClick={() => setDialog({ open: true, user: u })}>Edit</Button>
                                {u.id !== me?.id && <Button variant="ghost" size="sm" className="text-danger-text" aria-label={`Delete ${u.name}`} onClick={() => setRemoval({ open: true, user: u })}>Delete</Button>}
                            </>
                        ),
                    },
                ]}
            />
            <UserDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} user={dialog.user} isSelf={dialog.user?.id === me?.id} onSaved={() => { toast.success(dialog.user ? "User updated." : "User created."); reload(); }} />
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
    if (loading) return <ListSkeleton />;
    if (user?.role === "superadmin") return <UsersTable />;
    return <EmptyState title="Superadmins only">You do not have access to user management.</EmptyState>;
}
