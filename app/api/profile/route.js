import { handle } from "@/lib/server/handle";
import { updateProfile } from "@/lib/server/authController";

export const PATCH = handle(updateProfile);
