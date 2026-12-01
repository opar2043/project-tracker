import { handle } from "@/lib/server/handle";
import { updateUser } from "@/lib/server/user";

export const PATCH = handle(updateUser, { admin: true });
