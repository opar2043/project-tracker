import { handle } from "@/lib/server/handle";
import { me } from "@/lib/server/authController";

export const GET = handle(me, { beforePasswordChange: true });
