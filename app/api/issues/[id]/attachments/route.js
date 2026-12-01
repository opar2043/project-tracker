import { handle } from "@/lib/server/handle";
import { uploadAttachment } from "@/lib/server/attachment";

export const POST = handle(uploadAttachment, { multipart: true });
