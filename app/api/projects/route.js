import { handle } from "@/lib/server/handle";
import { listProjects, createProject } from "@/lib/server/project";

export const GET = handle(listProjects);
export const POST = handle(createProject);
