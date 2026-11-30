import { handle, json } from "@/lib/server/handle";

export const GET = handle(() => json({ ok: true }), { auth: false });
