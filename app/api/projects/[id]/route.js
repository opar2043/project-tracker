import { handle } from "@/lib/server/handle";
import { getProject, updateProject } from "@/lib/server/project";

export const GET = handle(getProject);
export const PATCH = handle(updateProject);
