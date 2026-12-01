import { handle } from "@/lib/server/handle";
import { changePassword } from "@/lib/server/authController";

export const POST = handle(changePassword, { beforePasswordChange: true });
