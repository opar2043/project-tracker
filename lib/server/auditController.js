import { AuditLog } from "./models.js";
import { json } from "./handle.js";
import { addDays } from "../domain.js";
import { startOfDay } from "./issue.js";
import { parseDate, parseId, parsePage, parseText } from "./validate.js";

export async function listAuditLogs({ query }) {
  const { page, limit, skip } = parsePage(query, 50);
  const filter = {};
  if (query.userId) filter.userId = parseId(query.userId, "user id");
  if (query.action) filter.action = parseText(query.action, "Action", { max: 50 });
  if (query.entity) filter.entity = parseText(query.entity, "Entity", { max: 50 });
  if (query.from || query.to) filter.at = {};
  if (query.from) filter.at.$gte = startOfDay(parseDate(query.from, "from date"));
  if (query.to) filter.at.$lt = startOfDay(addDays(parseDate(query.to, "to date"), 1));
  const [entries, total] = await Promise.all([
    AuditLog.find(filter).sort({ at: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  return json({ entries: entries.map(({ _id, ...e }) => ({ id: _id.toString(), ...e })), total, page, limit });
}
