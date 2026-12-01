"use client";

import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { ISSUE_CATEGORIES, ISSUE_STATUS, SEVERITY } from "@/lib/domain";

// `projects`: [{ id, code, name, people }]. A new issue may pick any of them.
export default function IssueDialog({ open, onOpenChange, projects, projectId, issue, onSaved, onDelete }) {
    const initial = {
        projectId: issue?.project.id || projectId || projects[0]?.id || "",
        title: issue?.title || "",
        description: issue?.description || "",
        category: issue?.category || "bug",
        severity: issue?.severity || "medium",
        status: issue?.status || "open",
        dueDate: issue?.dueDate || "",
        assignees: issue?.assignees.map((a) => a.id) || [],
        resolutionNote: issue?.resolutionNote || "",
    };

    async function save({ projectId: target, status, resolutionNote, ...values }) {
        const { data } = issue
            ? await api.patch(`/issues/${issue.id}`, { ...values, status, resolutionNote })
            : await api.post(`/projects/${target}/issues`, values);
        onSaved(data.issue);
    }

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={issue ? issue.issueId : "New issue log"}
            submitLabel={issue ? "Save changes" : "Log issue"}
            initial={initial}
            onSubmit={save}
            extra={issue && onDelete && <Button variant="ghost" className="text-danger-text sm:mr-auto" onClick={() => onDelete(issue)}>Delete</Button>}
        >
            {({ values, set }) => {
                const people = projects.find((p) => p.id === values.projectId)?.people || [];
                const changeProject = (e) => { set("projectId")(e); set("assignees")([]); };
                const toggle = (id, on) => set("assignees")(on ? [...values.assignees, id] : values.assignees.filter((a) => a !== id));
                const done = ["resolved", "closed"].includes(values.status);
                return (
                    <>
                        {!issue && projects.length > 1 && (
                            <Field id="issue-project" label="Project">
                                <Select id="issue-project" required value={values.projectId} onChange={changeProject}>{projects.map((p) => <option key={p.id} value={p.id}>{p.code ? `${p.code} · ${p.name}` : p.name}</option>)}</Select>
                            </Field>
                        )}
                        <Field id="issue-title" label="Title"><Input id="issue-title" required maxLength={200} value={values.title} onChange={set("title")} /></Field>
                        <Field id="issue-description" label="Description"><Textarea id="issue-description" maxLength={5000} value={values.description} onChange={set("description")} /></Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field id="issue-category" label="Category"><Select id="issue-category" value={values.category} onChange={set("category")}>{Object.entries(ISSUE_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></Field>
                            <Field id="issue-severity" label="Severity"><Select id="issue-severity" value={values.severity} onChange={set("severity")}>{Object.entries(SEVERITY).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}</Select></Field>
                            <Field id="issue-due" label="Due date"><Input id="issue-due" type="date" value={values.dueDate} onChange={set("dueDate")} /></Field>
                            {issue && <Field id="issue-status" label="Status"><Select id="issue-status" value={values.status} onChange={set("status")}>{[issue.status, ...ISSUE_STATUS[issue.status].next].map((key) => <option key={key} value={key}>{ISSUE_STATUS[key].label}</option>)}</Select></Field>}
                        </div>
                        {issue && done && <Field id="issue-resolution" label="Resolution note"><Textarea id="issue-resolution" maxLength={2000} value={values.resolutionNote} onChange={set("resolutionNote")} /></Field>}
                        <fieldset>
                            <legend className="mb-2 text-sm leading-none font-medium">Assignees</legend>
                            <div className="max-h-36 overflow-y-auto rounded-lg border border-input p-2">
                                {people.map((p) => <label key={p.id} className="flex min-h-9 items-center gap-2 rounded-lg px-1 text-sm hover:bg-accent"><input type="checkbox" className="size-4 accent-(--chart-line)" checked={values.assignees.includes(p.id)} onChange={(e) => toggle(p.id, e.target.checked)} />{p.name}</label>)}
                            </div>
                        </fieldset>
                    </>
                );
            }}
        </FormDialog>
    );
}
