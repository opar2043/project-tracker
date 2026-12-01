"use client";

import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { UserAvatar } from "@/components/shared/Avatars";
import DataTable from "@/components/shared/DataTable";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import api from "@/lib/api";
import { LOGIN_ENABLED } from "@/lib/config";
import { PASSWORD_MIN, USER_ROLES } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";

function PasswordField({ id, value, onChange }) {
    return <Field id={id} label="Temporary password" hint={`At least ${PASSWORD_MIN} characters. They must change it when they sign in.`}><Input id={id} type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} value={value} onChange={onChange} /></Field>;
}

function UserDialog({ open, onOpenChange, user, isSelf, onSaved }) {
    const initial = { name: user?.name || "", email: user?.email || "", designation: user?.designation || "", department: user?.department || "", role: user?.role || "member", password: "" };

    async function save({ password, role, ...body }) {
        if (LOGIN_ENABLED && !isSelf) body.role = role;
        if (LOGIN_ENABLED && !user) body.password = password;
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
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="user-designation" label="Designation"><Input id="user-designation" maxLength={80} value={values.designation} onChange={set("designation")} /></Field>
                        <Field id="user-department" label="Department"><Input id="user-department" maxLength={80} value={values.department} onChange={set("department")} /></Field>
                    </div>
                    {LOGIN_ENABLED && <Field id="user-role" label="Role"><Select id="user-role" disabled={isSelf} value={values.role} onChange={set("role")}>{Object.entries(USER_ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></Field>}
                    {LOGIN_ENABLED && !user && <PasswordField id="user-password" value={values.password} onChange={set("password")} />}
                </>
            )}
        </FormDialog>
    );
}

function UsersTable() {
    const { user: me } = useAuth();
    const { data, error, loading, reload } = useFetch("/users");
    const [dialog, setDialog] = useState({ open: false, user: null });
    const [reset, setReset] = useState({ open: false, user: null });
    const [toggle, setToggle] = useState({ open: false, user: null });

    if (loading) return <ListSkeleton />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    const active = toggle.user?.isActive;
    const columns = [
        { key: "name", header: "Name", cell: (u) => <span className="flex items-center gap-3 whitespace-nowrap"><UserAvatar name={u.name} /><span><span className="block font-medium">{u.name}{u.id === me?.id && <span className="font-normal text-muted-foreground"> {LOGIN_ENABLED ? "(you)" : "(default)"}</span>}</span><span className="block text-xs text-muted-foreground">{u.email}</span></span></span> },
        { key: "designation", header: "Designation", cell: (u) => [u.designation, u.department].filter(Boolean).join(" · ") || <span className="text-muted-foreground">—</span> },
        ...(LOGIN_ENABLED ? [
            { key: "role", header: "Role", cell: (u) => USER_ROLES[u.role] },
            { key: "lastLoginAt", header: "Last login", className: "whitespace-nowrap", cell: (u) => formatDateTime(u.lastLoginAt) || <span className="text-muted-foreground">Never</span> },
        ] : []),
        { key: "isActive", header: "Status", cell: (u) => <Badge tone={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge> },
        {
            key: "actions", header: "Actions", srHeader: true, className: "text-right whitespace-nowrap",
            cell: (u) => (
                <>
                    <Button variant="ghost" size="sm" onClick={() => setDialog({ open: true, user: u })}>Edit<span className="sr-only"> {u.name}</span></Button>
                    {LOGIN_ENABLED && u.id !== me?.id && <Button variant="ghost" size="sm" onClick={() => setReset({ open: true, user: u })}>Reset password<span className="sr-only"> of {u.name}</span></Button>}
                    {u.id !== me?.id && <Button variant="ghost" size="sm" className={u.isActive ? "text-danger-text" : undefined} onClick={() => setToggle({ open: true, user: u })}>{u.isActive ? "Deactivate" : "Activate"}<span className="sr-only"> {u.name}</span></Button>}
                </>
            ),
        },
    ];

    return (
        <>
            <PageHeader title="Users" description={LOGIN_ENABLED ? "Accounts and access." : "People you can add to projects and assign issues to."}><Button onClick={() => setDialog({ open: true, user: null })}><LuPlus aria-hidden />Add user</Button></PageHeader>
            <DataTable label="Users" rows={data.users} columns={columns} />
            <UserDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} user={dialog.user} isSelf={dialog.user?.id === me?.id} onSaved={() => { toast.success(dialog.user ? "User updated." : "User created."); reload(); }} />
            <FormDialog
                open={reset.open}
                onOpenChange={(open) => setReset((r) => ({ ...r, open }))}
                title="Reset password"
                description={`${reset.user?.name} will be signed out everywhere.`}
                submitLabel="Reset password"
                initial={{ password: "" }}
                onSubmit={async ({ password }) => { await api.post(`/users/${reset.user.id}/reset-password`, { password }); toast.success("Password reset."); reload(); }}
            >
                {({ values, set }) => <PasswordField id="reset-password" value={values.password} onChange={set("password")} />}
            </FormDialog>
            <ConfirmDialog
                open={toggle.open}
                onOpenChange={(open) => setToggle((t) => ({ ...t, open }))}
                title={active ? "Deactivate this user?" : "Activate this user?"}
                description={active ? `${toggle.user?.name} can no longer sign in or be assigned. Their projects, issues and history stay.` : `${toggle.user?.name} will have access again.`}
                confirmLabel={active ? "Deactivate" : "Activate"}
                confirmVariant={active ? "destructive" : "default"}
                onConfirm={async () => { await api.patch(`/users/${toggle.user.id}`, { isActive: !active }); toast.success(active ? "User deactivated." : "User activated."); reload(); }}
            />
        </>
    );
}

export default function UsersPage() {
    const { isAdmin, loading } = useAuth();
    if (loading) return <ListSkeleton />;
    if (isAdmin) return <UsersTable />;
    return <EmptyState title="Admins only">You do not have access to user management.</EmptyState>;
}
