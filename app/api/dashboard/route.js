import { handle } from "@/lib/server/handle";
import { getDashboard } from "@/lib/server/dashboard";

export const GET = handle(getDashboard);
