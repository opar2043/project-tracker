import { handle } from "@/lib/server/handle";
import { issueHistory } from "@/lib/server/issue";

export const GET = handle(issueHistory);
