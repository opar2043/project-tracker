"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { LuArrowLeft, LuCalendar, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { toast } from "sonner";
import PageHeader from "@/components/shared/PageHeader";
import ConfirmDialog from "@/components/ConfirmDialog";
import ProjectDialog from "@/components/ProjectDialog";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { TaskProgress } from "@/components/shared/ProgressBar";
import TaskDialog from "@/components/TaskDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import api from "@/lib/api";
import { errorMessage, formatDate, PRIORITY, PROJECT_STATUS, TASK_STATUS, today } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";

function TaskCard({ task, onOpen, onStatus, busy }) {
    const overdue = task.status !== "done" && task.dueDate && task.dueDate < today();
    return (
        <li className="rounded-lg border border-border bg-surface p-3">
            <button type="button" onClick={onOpen} className="block w-full rounded text-left text-sm font-medium break-words text-foreground hover:text-info-text ">{task.title}</button>
            {task.description && <p className="mt-1 line-clamp-2 text-xs break-words text-muted-foreground">{task.description}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge tone={PRIORITY[task.priority].tone}>{PRIORITY[task.priority].label}</Badge>
                {task.dueDate && <span className={`flex items-center gap-1 ${overdue ? "font-medium text-danger-text" : ""}`}><LuCalendar />{formatDate(task.dueDate)}</span>}
                {task.assignee && <span className="truncate">{task.assignee.name}</span>}
            </div>
            <Select aria-label={`Status of "${task.title}"`} className="mt-3 h-8 md:text-xs" value={task.status} disabled={busy} onChange={(e) => onStatus(e.target.value)}>
                {Object.entries(TASK_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
            </Select>
        </li>
    );
}

export default function ProjectPage() {
    const { id } = useParams();
    const router = useRouter();
    const { data, error, status, loading, reload } = useFetch(`/projects/${id}`);
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [taskDialog, setTaskDialog] = useState({ open: false, task: null });
    const [taskDelete, setTaskDelete] = useState({ open: false, task: null });
    const [busyTask, setBusyTask] = useState(null);

    async function changeStatus(task, value) {
        setBusyTask(task.id);
        try {
            await api.patch(`/tasks/${task.id}`, { status: value });
            reload();
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setBusyTask(null);
        }
    }

    const project = data?.project;
    return (
        <>
            <Link href="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><LuArrowLeft />All projects</Link>
            {loading && <ListSkeleton />}
            {project && <PageHeader title={project.name} />}
            {error && (status === 404 || status === 400
                ? <EmptyState title="Project not found">It may have been deleted, or you are not a member.</EmptyState>
                : <ErrorState message={error} onRetry={reload} />)}
            {project && (
                <>
                    <section className="rounded-xl border border-border bg-surface p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                    <Badge tone={PROJECT_STATUS[project.status].tone}>{PROJECT_STATUS[project.status].label}</Badge>
                                    {project.dueDate && <span className="flex items-center gap-1.5"><LuCalendar />Due {formatDate(project.dueDate)}</span>}
                                </div>
                                {project.description && <p className="max-w-prose text-sm break-words whitespace-pre-wrap text-foreground">{project.description}</p>}
                                <p className="text-sm text-muted-foreground">Owner: {project.owner?.name || "Unknown"}{project.members.length > 0 && ` · Members: ${project.members.map((m) => m.name).join(", ")}`}</p>
                            </div>
                            {project.canManage && (
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => setEditing(true)}><LuPencil />Edit</Button>
                                    <Button variant="outline" size="sm" className="text-danger-text" onClick={() => setDeleting(true)}><LuTrash2 />Delete</Button>
                                </div>
                            )}
                        </div>
                        <div className="mt-4"><TaskProgress done={project.doneCount} total={project.taskCount} /></div>
                    </section>

                    <div className="mt-6 mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-foreground">Tasks</h2>
                        <Button size="sm" onClick={() => setTaskDialog({ open: true, task: null })}><LuPlus />Add task</Button>
                    </div>
                    <div className="grid items-start gap-4 md:grid-cols-3">
                        {Object.entries(TASK_STATUS).map(([key, column]) => {
                            const tasks = data.tasks.filter((t) => t.status === key);
                            return (
                                <section key={key} aria-label={column.label} className="rounded-xl bg-muted p-3">
                                    <h3 className="mb-3 flex justify-between px-1 text-sm font-medium text-foreground">{column.label}<span className="text-muted-foreground tabular-nums">{tasks.length}</span></h3>
                                    {tasks.length
                                        ? <ul className="space-y-2">{tasks.map((task) => <TaskCard key={task.id} task={task} busy={busyTask === task.id} onOpen={() => setTaskDialog({ open: true, task })} onStatus={(value) => changeStatus(task, value)} />)}</ul>
                                        : <p className="py-4 text-center text-xs text-muted-foreground">No tasks</p>}
                                </section>
                            );
                        })}
                    </div>

                    <ProjectDialog open={editing} onOpenChange={setEditing} project={project} onSaved={() => { toast.success("Project updated."); reload(); }} />
                    <TaskDialog
                        open={taskDialog.open}
                        onOpenChange={(open) => setTaskDialog((d) => ({ ...d, open }))}
                        project={project}
                        task={taskDialog.task}
                        onSaved={() => { toast.success(taskDialog.task ? "Task updated." : "Task added."); reload(); }}
                        onDelete={(task) => { setTaskDialog((d) => ({ ...d, open: false })); setTaskDelete({ open: true, task }); }}
                    />
                    <ConfirmDialog
                        open={taskDelete.open}
                        onOpenChange={(open) => setTaskDelete((d) => ({ ...d, open }))}
                        title="Delete this task?"
                        description={`“${taskDelete.task?.title}” will be permanently deleted.`}
                        onConfirm={async () => { await api.delete(`/tasks/${taskDelete.task.id}`); toast.success("Task deleted."); reload(); }}
                    />
                    <ConfirmDialog
                        open={deleting}
                        onOpenChange={setDeleting}
                        title="Delete this project?"
                        description={`“${project.name}” and all of its tasks will be permanently deleted.`}
                        onConfirm={async () => { await api.delete(`/projects/${project.id}`); toast.success("Project deleted."); router.replace("/projects"); }}
                    />
                </>
            )}
        </>
    );
}
