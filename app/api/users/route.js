import { handle } from "@/lib/server/handle";
import { listUsers, createUser } from "@/lib/server/user";

export const GET = handle(listUsers, { admin: true });
export const POST = handle(createUser, { admin: true });
