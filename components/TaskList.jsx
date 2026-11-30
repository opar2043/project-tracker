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
        <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {tasks.map((task) => {
                const done = task.status === "done";
                const overdue = !done && task.dueDate && task.dueDate < today();
                return (
                    <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                        <input type="checkbox" className="size-4 shrink-0 accent-indigo-600" checked={done} disabled={busyId === task.id} onChange={() => toggle(task)} aria-label={`Mark "${task.title}" as ${done ? "not done" : "done"}`} />
                        <div className="min-w-0 flex-1">
                            <p className={`truncate text-sm ${done ? "text-zinc-400 line-through" : "text-zinc-900"}`}>{task.title}</p>
                            <p className="truncate text-xs text-zinc-500">
                                <Link href={`/projects/${task.projectId}`} className="hover:text-indigo-700 hover:underline">{task.projectName}</Link>
                                {task.assignee && ` · ${task.assignee.name}`}
                            </p>
                        </div>
                        {task.dueDate && <span className={`shrink-0 text-xs ${overdue ? "font-medium text-red-700" : "text-zinc-500"}`}>{formatDate(task.dueDate)}</span>}
                        <Badge className={`max-sm:hidden ${PRIORITY[task.priority].className}`}>{PRIORITY[task.priority].label}</Badge>
                    </li>
                );
            })}
        </ul>
    );
}
