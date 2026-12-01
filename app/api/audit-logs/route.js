import { handle } from "@/lib/server/handle";
import { listAuditLogs } from "@/lib/server/auditController";

export const GET = handle(listAuditLogs, { admin: true });
