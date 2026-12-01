import { handle } from "@/lib/server/handle";
import { navCounts } from "@/lib/server/issue";

export const GET = handle(navCounts);
