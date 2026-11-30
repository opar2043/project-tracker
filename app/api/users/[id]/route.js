import { handle } from "@/lib/server/handle";
import { updateUser, deleteUser } from "@/lib/server/user";

export const PATCH = handle(updateUser, { role: "superadmin" });
export const DELETE = handle(deleteUser, { role: "superadmin" });
