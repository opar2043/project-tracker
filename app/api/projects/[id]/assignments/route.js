import { handle } from "@/lib/server/handle";
import { assignmentHistory } from "@/lib/server/project";

export const GET = handle(assignmentHistory);
