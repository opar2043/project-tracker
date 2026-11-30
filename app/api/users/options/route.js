import { handle } from "@/lib/server/handle";
import { listUserOptions } from "@/lib/server/user";

export const GET = handle(listUserOptions);
