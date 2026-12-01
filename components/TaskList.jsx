"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import { errorMessage, formatDate, PRIORITY, today } from "@/lib/format";

// Cross-project task rows with a done checkbox.
export default function TaskList({ tasks, onChanged }) {
    const [busyId, setBusyId] = useState(null);

    async function toggle(task) {
        setBusyId(task.id);
        try {
            await api.patch(`/tasks/${task.id}`, { status: task.status === "done" ? "todo" : "done" });
            onChanged();
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setBusyId(null);
        }
    }

    return (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
            {tasks.map((task) => {
                const done = task.status === "done";
                const overdue = !done && task.dueDate && task.dueDate < today();
                return (
                    <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                        <input type="checkbox" className="size-4 shrink-0 accent-(--chart-line)" checked={done} disabled={busyId === task.id} onChange={() => toggle(task)} aria-label={`Mark "${task.title}" as ${done ? "not done" : "done"}`} />
                        <div className="min-w-0 flex-1">
                            <p className={`truncate text-sm ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{task.title}</p>
                            <p className="truncate text-xs text-muted-foreground">
                                <Link href={`/projects/${task.projectId}`} className="hover:text-info-text hover:underline">{task.projectName}</Link>
                                {task.assignee && ` · ${task.assignee.name}`}
                            </p>
                        </div>
                        {task.dueDate && <span className={`shrink-0 text-xs ${overdue ? "font-medium text-danger-text" : "text-muted-foreground"}`}>{formatDate(task.dueDate)}</span>}
                        <Badge tone={PRIORITY[task.priority].tone} className="max-sm:hidden">{PRIORITY[task.priority].label}</Badge>
                    </li>
                );
            })}
        </ul>
    );
}
