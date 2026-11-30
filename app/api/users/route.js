import { handle } from "@/lib/server/handle";
import { listUsers, createUser } from "@/lib/server/user";

export const GET = handle(listUsers, { role: "superadmin" });
export const POST = handle(createUser, { role: "superadmin" });
