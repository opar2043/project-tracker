import { AuditLog } from "./models.js";

// The nearest proxy appends the last address, so earlier ones can be forged.
export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return forwarded.split(",").pop().trim() || "unknown";
}

// Never pass passwords or tokens in `changes`.
export async function audit(request, user, action, entity, details = {}, session) {
  await AuditLog.create([{
    userId: user?.id ?? user?._id ?? null,
    userName: user?.name || "",
    action,
    entity,
    entityId: String(details.id ?? ""),
    entityLabel: details.label || "",
    changes: details.changes ?? null,
    ip: clientIp(request),
    userAgent: (request.headers.get("user-agent") || "").slice(0, 300),
    at: new Date(),
  }], { session });
}

const plain = (value) => {
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object" && value.toHexString) return value.toString();
  if (value instanceof Date) return value.toISOString();
  return value ?? null;
};

// [{ field, old, new }] for the keys of `updates` that really differ.
export function diff(before, updates) {
  return Object.keys(updates)
    .map((field) => ({ field, old: plain(before[field]), new: plain(updates[field]) }))
    .filter((c) => JSON.stringify(c.old) !== JSON.stringify(c.new));
}
