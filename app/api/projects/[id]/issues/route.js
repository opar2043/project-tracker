import { handle } from "@/lib/server/handle";
import { createIssue } from "@/lib/server/issue";

export const POST = handle(createIssue);
