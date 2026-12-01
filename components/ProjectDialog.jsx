"use client";

import { useEffect, useState } from "react";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { PROJECT_STATUS } from "@/lib/format";

function MemberPicker({ ownerId, value, onChange }) {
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
    const others = users.filter((u) => u.id !== ownerId);
    if (!others.length) return <p className="text-sm text-muted-foreground">No one else to add yet.</p>;

    return (
        <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-input p-2">
            {others.map((u) => (
                <label key={u.id} className="flex items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-accent">
                    <input
                        type="checkbox"
                        className="accent-(--chart-line)"
                        checked={value.includes(u.id)}
                        onChange={(e) => onChange(e.target.checked ? [...value, u.id] : value.filter((id) => id !== u.id))}
                    />
                    {u.name}
                </label>
            ))}
        </div>
    );
}

export default function ProjectDialog({ open, onOpenChange, project, ownerId, onSaved }) {
    const initial = {
        name: project?.name || "",
        description: project?.description || "",
        status: project?.status || "active",
        dueDate: project?.dueDate || "",
        memberIds: project?.members.map((m) => m.id) || [],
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
                        <Field id="project-status" label="Status">
                            <Select id="project-status" value={values.status} onChange={set("status")}>
                                {Object.entries(PROJECT_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                            </Select>
                        </Field>
                        <Field id="project-due" label="Due date"><Input id="project-due" type="date" value={values.dueDate} onChange={set("dueDate")} /></Field>
                    </div>
                    <fieldset className="space-y-1.5">
                        <legend className="mb-1.5 text-sm leading-none font-medium">Members</legend>
                        <MemberPicker ownerId={project ? project.owner?.id : ownerId} value={values.memberIds} onChange={set("memberIds")} />
                    </fieldset>
                </>
            )}
        </FormDialog>
    );
}
