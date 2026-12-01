"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuArchive, LuArchiveRestore, LuArrowLeft, LuCalendar, LuPencil, LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import IssueDialog from "@/components/IssueDialog";
import ProjectDialog from "@/components/ProjectDialog";
import { AvatarStack } from "@/components/shared/Avatars";
import HealthDot from "@/components/shared/HealthDot";
import PageHeader from "@/components/shared/PageHeader";
import { IssueProgress } from "@/components/shared/ProgressBar";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { ISSUE_STATUS, PROJECT_STATUS, SEVERITY } from "@/lib/domain";
import { errorMessage, formatDate } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";
import { cn } from "@/lib/utils";

const COLUMNS = [
    { label: "Open", statuses: ["open", "reopened"] },
    { label: "In Progress", statuses: ["in_progress"] },
    { label: "Resolved", statuses: ["resolved", "closed"] },
];

function IssueCard({ issue, onOpen, onStatus, busy, readOnly }) {
    return (
        <li className="rounded-lg border border-border bg-surface p-4">
            <p className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">{issue.issueId}<Badge tone={SEVERITY[issue.severity].tone}>{SEVERITY[issue.severity].label}</Badge></p>
            <button type="button" onClick={onOpen} className="block w-full rounded text-left text-sm font-medium break-words text-foreground hover:text-info-text">{issue.title}</button>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                {issue.dueDate ? <span className={cn("flex items-center gap-1.5", issue.overdue && "font-medium text-danger-text")}><LuCalendar aria-hidden />{formatDate(issue.dueDate)}</span> : <span />}
                <AvatarStack people={issue.assignees} max={3} />
            </div>
            <Select aria-label={`Status of "${issue.title}"`} className="mt-3 h-8 md:text-xs" value={issue.status} disabled={busy || readOnly} onChange={(e) => onStatus(e.target.value)}>
                {[issue.status, ...ISSUE_STATUS[issue.status].next].map((key) => <option key={key} value={key}>{ISSUE_STATUS[key].label}</option>)}
            </Select>
        </li>
    );
}

export default function ProjectPage() {
    const { id } = useParams();
    const router = useRouter();
    const linked = useSearchParams().get("issue");
    const { isAdmin } = useAuth();
    const { data, error, status, loading, reload } = useFetch(`/projects/${id}`);
    const issues = useFetch(`/issues?projectId=${id}&limit=100`);
    const linkedIssue = useFetch(linked ? `/issues/${linked}` : null);
    const [editing, setEditing] = useState(false);
    const [archiving, setArchiving] = useState(false);
    const [dialog, setDialog] = useState({ open: false, issue: null });
    const [removal, setRemoval] = useState({ open: false, issue: null });
    const [busyId, setBusyId] = useState(null);

    const project = data?.project;
    const readOnly = Boolean(project?.archivedAt);
    // A link such as ?issue=… opens that issue straight away.
    const shownDialog = linked && linkedIssue.data && !dialog.open ? { open: true, issue: linkedIssue.data.issue } : dialog;
    const closeLinked = () => linked && router.replace(`/projects/${id}`);
    const refresh = () => { reload(); issues.reload(); };

    async function changeStatus(issue, value) {
        setBusyId(issue.id);
        try {
            await api.patch(`/issues/${issue.id}`, { status: value });
            refresh();
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setBusyId(null);
        }
    }

    return (
        <>
            <Link href="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><LuArrowLeft aria-hidden />All projects</Link>
            {loading && <ListSkeleton />}
            {error && (status === 404 || status === 400
                ? <EmptyState title="Project not found">It may not exist, or you are not a member.</EmptyState>
                : <ErrorState message={error} onRetry={reload} />)}
            {project && (
                <>
                    <PageHeader title={project.name} description={[project.code, project.client, project.department].filter(Boolean).join(" · ")}>
                        {project.canManage && !readOnly && <Button variant="outline" onClick={() => setEditing(true)}><LuPencil aria-hidden />Edit</Button>}
                        {project.canManage && <Button variant="outline" onClick={() => setArchiving(true)}>{readOnly ? <LuArchiveRestore aria-hidden /> : <LuArchive aria-hidden />}{readOnly ? "Restore" : "Archive"}</Button>}
                    </PageHeader>
                    {readOnly && <p className="mb-5 rounded-xl border border-border bg-surface px-5 py-3 text-sm text-muted-foreground">This project is archived and read-only.</p>}
                    <section aria-label="Summary" className="rounded-xl border border-border bg-surface p-5">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                            <Badge tone={PROJECT_STATUS[project.status].tone}>{PROJECT_STATUS[project.status].label}</Badge>
                            <HealthDot health={project.health} label={project.delayed ? "Delayed" : undefined} />
                            {(project.startDate || project.dueDate) && <span className="flex items-center gap-1.5"><LuCalendar aria-hidden />{formatDate(project.startDate) || "No start"} – {formatDate(project.dueDate) || "No end"}</span>}
                        </div>
                        {project.description && <p className="mt-3 max-w-prose text-sm break-words whitespace-pre-wrap text-foreground">{project.description}</p>}
                        <p className="mt-3 text-sm text-muted-foreground">Owner: {project.owner?.name || "Unknown"}{project.members.length > 0 && ` · Members: ${project.members.map((m) => (m.role === "pm" ? `${m.name} (PM)` : m.name)).join(", ")}`}</p>
                        <div className="mt-4"><IssueProgress project={project} /></div>
                    </section>

                    <div className="mt-8 mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-foreground">Issues</h2>
                        {!readOnly && <Button onClick={() => setDialog({ open: true, issue: null })}><LuPlus aria-hidden />New issue</Button>}
                    </div>
                    {issues.error && <ErrorState message={issues.error} onRetry={issues.reload} />}
                    {issues.data && (
                        <div className="grid items-start gap-5 md:grid-cols-3">
                            {COLUMNS.map((column) => {
                                const list = issues.data.issues.filter((i) => column.statuses.includes(i.status));
                                return (
                                    <section key={column.label} aria-label={column.label} className="rounded-xl border border-border p-3">
                                        <h3 className="mb-3 flex justify-between px-1 text-sm font-medium text-foreground">{column.label}<span className="text-muted-foreground tabular-nums">{list.length}</span></h3>
                                        {list.length
                                            ? <ul className="space-y-3">{list.map((issue) => <IssueCard key={issue.id} issue={issue} readOnly={readOnly} busy={busyId === issue.id} onOpen={() => setDialog({ open: true, issue })} onStatus={(value) => changeStatus(issue, value)} />)}</ul>
                                            : <p className="py-4 text-center text-xs text-muted-foreground">No issues</p>}
                                    </section>
                                );
                            })}
                        </div>
                    )}
                    {issues.data?.total > 100 && <p className="mt-4 text-sm text-muted-foreground">Showing the latest 100 of {issues.data.total}. <Link className="text-info-text underline" href={`/issues?projectId=${id}`}>See all</Link></p>}

                    <ProjectDialog open={editing} onOpenChange={setEditing} project={project} onSaved={() => { toast.success("Project updated."); refresh(); }} />
                    <IssueDialog
                        key={shownDialog.issue?.id || "new"}
                        open={shownDialog.open}
                        onOpenChange={(open) => { setDialog((d) => ({ ...d, open })); if (!open) closeLinked(); }}
                        projects={[{ id: project.id, code: project.code, name: project.name, people: [project.owner, ...project.members].filter(Boolean) }]}
                        projectId={project.id}
                        issue={shownDialog.issue}
                        onSaved={(saved) => { toast.success(shownDialog.issue ? "Issue updated." : `${saved.issueId} logged.`); refresh(); }}
                        onDelete={isAdmin ? (issue) => { setDialog((d) => ({ ...d, open: false })); closeLinked(); setRemoval({ open: true, issue }); } : undefined}
                    />
                    <FormDialog
                        open={removal.open}
                        onOpenChange={(open) => setRemoval((r) => ({ ...r, open }))}
                        title={`Delete ${removal.issue?.issueId || "issue"}?`}
                        description="It will be hidden everywhere. The record and its history are kept."
                        submitLabel="Delete issue"
                        initial={{ reason: "" }}
                        onSubmit={async ({ reason }) => { await api.delete(`/issues/${removal.issue.id}`, { data: { reason } }); toast.success("Issue deleted."); refresh(); }}
                    >
                        {({ values, set }) => <Field id="delete-reason" label="Reason"><Textarea id="delete-reason" required maxLength={500} value={values.reason} onChange={set("reason")} /></Field>}
                    </FormDialog>
                    <ConfirmDialog
                        open={archiving}
                        onOpenChange={setArchiving}
                        title={readOnly ? "Restore this project?" : "Archive this project?"}
                        description={readOnly ? "It becomes editable again." : "It becomes read-only and leaves the main lists. Nothing is deleted."}
                        confirmLabel={readOnly ? "Restore" : "Archive"}
                        confirmVariant="default"
                        onConfirm={async () => { await api.post(`/projects/${project.id}/archive`, { archived: !readOnly }); toast.success(readOnly ? "Project restored." : "Project archived."); refresh(); }}
                    />
                </>
            )}
        </>
    );
}
