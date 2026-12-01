import { handle } from "@/lib/server/handle";
import { archiveProject } from "@/lib/server/project";

export const POST = handle(archiveProject);
