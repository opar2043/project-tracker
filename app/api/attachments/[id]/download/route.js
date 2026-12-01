import { handle } from "@/lib/server/handle";
import { downloadAttachment } from "@/lib/server/attachment";

export const GET = handle(downloadAttachment);
