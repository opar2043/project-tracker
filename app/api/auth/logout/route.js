import { handle } from "@/lib/server/handle";
import { logout } from "@/lib/server/authController";

export const POST = handle(logout, { auth: false });
