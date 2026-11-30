import { handle } from "@/lib/server/handle";
import { createTask } from "@/lib/server/task";

export const POST = handle(createTask);
