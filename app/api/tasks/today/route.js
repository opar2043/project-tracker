import { handle } from "@/lib/server/handle";
import { todayTasks } from "@/lib/server/task";

export const GET = handle(todayTasks);
