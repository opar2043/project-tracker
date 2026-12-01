"use client";

import { useEffect, useState } from "react";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { PROJECT_ROLES, PROJECT_STATUS } from "@/lib/domain";

function MemberPicker({ ownerId, value, current, onChange }) {
    const [users, setUsers] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        api.get("/users/options")
            .then(({ data }) => { if (!cancelled) setUsers(data.users); })
            .catch(() => { if (!cancelled) setFailed(true); });
        return () => { cancelled = true; };
    }, []);

    if (failed) return <p className="text-sm text-danger-text">Could not load people.</p>;
    if (!users) return <p className="text-sm text-muted-foreground">Loading people…</p>;
    // Inactive members stay listed so they can be removed.
    const known = new Set(users.map((u) => u.id));
    const people = [...users, ...current.filter((m) => !known.has(m.id)).map((m) => ({ id: m.id, name: `${m.name} (inactive)` }))].filter((u) => u.id !== ownerId);
    if (!people.length) return <p className="text-sm text-muted-foreground">No one else to add yet.</p>;

    return (
        <ul className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-input p-2">
            {people.map((u) => {
                const member = value.find((m) => m.userId === u.id);
                return (
                    <li key={u.id} className="flex min-h-9 items-center gap-2 rounded-lg px-1 text-sm hover:bg-accent">
                        <label className="flex flex-1 items-center gap-2 py-1">
                            <input type="checkbox" className="size-4 accent-(--chart-line)" checked={Boolean(member)} onChange={(e) => onChange(e.target.checked ? [...value, { userId: u.id, role: "member" }] : value.filter((m) => m.userId !== u.id))} />
                            {u.name}
                        </label>
                        {member && (
                            <Select aria-label={`Project role of ${u.name}`} className="h-8 w-40" value={member.role} onChange={(e) => onChange(value.map((m) => (m.userId === u.id ? { ...m, role: e.target.value } : m)))}>
                                {Object.entries(PROJECT_ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                            </Select>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export default function ProjectDialog({ open, onOpenChange, project, ownerId, onSaved }) {
    const initial = {
        name: project?.name || "",
        description: project?.description || "",
        client: project?.client || "",
        department: project?.department || "",
        status: project?.status || "active",
        startDate: project?.startDate || "",
        dueDate: project?.dueDate || "",
        members: project?.members.map((m) => ({ userId: m.id, role: m.role })) || [],
    };

    async function save(values) {
        const { data } = project
            ? await api.patch(`/projects/${project.id}`, values)
            : await api.post("/projects", values);
        onSaved(data.project);
    }

    return (
        <FormDialog open={open} onOpenChange={onOpenChange} title={project ? "Edit project" : "New project"} submitLabel={project ? "Save changes" : "Create project"} initial={initial} onSubmit={save}>
            {({ values, set }) => (
                <>
                    <Field id="project-name" label="Name"><Input id="project-name" required maxLength={100} value={values.name} onChange={set("name")} /></Field>
                    <Field id="project-description" label="Description"><Textarea id="project-description" maxLength={2000} value={values.description} onChange={set("description")} /></Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="project-client" label="Client"><Input id="project-client" maxLength={100} value={values.client} onChange={set("client")} /></Field>
                        <Field id="project-department" label="Department"><Input id="project-department" maxLength={80} value={values.department} onChange={set("department")} /></Field>
                        <Field id="project-start" label="Start date"><Input id="project-start" type="date" value={values.startDate} onChange={set("startDate")} /></Field>
                        <Field id="project-due" label="Planned end"><Input id="project-due" type="date" value={values.dueDate} onChange={set("dueDate")} /></Field>
                        <Field id="project-status" label="Status">
                            <Select id="project-status" value={values.status} onChange={set("status")}>
                                {Object.entries(PROJECT_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                            </Select>
                        </Field>
                    </div>
                    <fieldset>
                        <legend className="mb-2 text-sm leading-none font-medium">Members</legend>
                        <MemberPicker ownerId={project ? project.owner?.id : ownerId} current={project?.members || []} value={values.members} onChange={set("members")} />
                    </fieldset>
                </>
            )}
        </FormDialog>
    );
}
