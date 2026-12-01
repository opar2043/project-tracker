import { handle } from "@/lib/server/handle";
import { resetPassword } from "@/lib/server/user";

export const POST = handle(resetPassword, { admin: true });
