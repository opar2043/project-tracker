import { handle } from "@/lib/server/handle";
import { login } from "@/lib/server/authController";

export const POST = handle(login, { auth: false });
