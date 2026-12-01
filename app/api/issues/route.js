import { handle } from "@/lib/server/handle";
import { listIssues } from "@/lib/server/issue";

export const GET = handle(listIssues);
