import { handle } from "@/lib/server/handle";
import { adminDashboard } from "@/lib/server/dashboard";

export const GET = handle(adminDashboard, { admin: true });
