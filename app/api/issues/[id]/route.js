import { handle } from "@/lib/server/handle";
import { getIssue, updateIssue, deleteIssue } from "@/lib/server/issue";

export const GET = handle(getIssue);
export const PATCH = handle(updateIssue);
export const DELETE = handle(deleteIssue);
