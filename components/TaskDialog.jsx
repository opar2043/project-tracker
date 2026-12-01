"use client";

import Field from "@/components/Field";
import FormDialog from "@/components/FormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { PRIORITY, TASK_STATUS } from "@/lib/format";

const options = (map) => Object.entries(map).map(([key, item]) => <option key={key} value={key}>{item.label}</option>);

export default function TaskDialog({ open, onOpenChange, project, task, onSaved, onDelete }) {
    const people = [project.owner, ...project.members].filter(Boolean);
    const initial = {
        title: task?.title || "",
        description: task?.description || "",
        status: task?.status || "todo",
        priority: task?.priority || "medium",
        dueDate: task?.dueDate || "",
        assigneeId: task?.assignee?.id || "",
    };

    async function save(values) {
        if (task) await api.patch(`/tasks/${task.id}`, values);
        else await api.post(`/projects/${project.id}/tasks`, values);
        onSaved();
    }

    return (
        <FormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={task ? "Edit task" : "New task"}
            submitLabel={task ? "Save changes" : "Add task"}
            initial={initial}
            onSubmit={save}
            extra={task && <Button variant="ghost" className="text-danger-text sm:mr-auto" onClick={() => onDelete(task)}>Delete</Button>}
        >
            {({ values, set }) => (
                <>
                    <Field id="task-title" label="Title"><Input id="task-title" required maxLength={200} value={values.title} onChange={set("title")} /></Field>
                    <Field id="task-description" label="Description"><Textarea id="task-description" maxLength={2000} value={values.description} onChange={set("description")} /></Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="task-status" label="Status"><Select id="task-status" value={values.status} onChange={set("status")}>{options(TASK_STATUS)}</Select></Field>
                        <Field id="task-priority" label="Priority"><Select id="task-priority" value={values.priority} onChange={set("priority")}>{options(PRIORITY)}</Select></Field>
                        <Field id="task-due" label="Due date"><Input id="task-due" type="date" value={values.dueDate} onChange={set("dueDate")} /></Field>
                        <Field id="task-assignee" label="Assignee">
                            <Select id="task-assignee" value={values.assigneeId} onChange={set("assigneeId")}>
                                <option value="">Unassigned</option>
                                {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </Select>
                        </Field>
                    </div>
                </>
            )}
        </FormDialog>
    );
}
