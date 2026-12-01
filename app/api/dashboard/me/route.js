import { handle } from "@/lib/server/handle";
import { myDashboard } from "@/lib/server/dashboard";

export const GET = handle(myDashboard);
