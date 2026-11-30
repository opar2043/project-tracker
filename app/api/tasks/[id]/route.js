import { handle } from "@/lib/server/handle";
import { updateTask, deleteTask } from "@/lib/server/task";

export const PATCH = handle(updateTask);
export const DELETE = handle(deleteTask);
