import { ISSUE_CATEGORIES, ISSUE_STATUS, OPEN_STATUSES, SEVERITY, addDays, isOpenStatus } from "../domain.js";
import { assertNotArchived, findProject, isAdmin, projectFilter, projectPeople, userMap } from "./access.js";
import { listAttachments } from "./attachment.js";
import { audit, diff } from "./audit.js";
import { nextIssueId } from "./counters.js";
import { inTransaction } from "./db.js";
import { json } from "./handle.js";
import { Issue, IssueHistory, Project } from "./models.js";
import { HttpError, businessToday, parseDate, parseEnum, parseId, parseIds, parsePage, parseTags, parseText } from "./validate.js";

// Midnight in Dhaka (UTC+6, no daylight saving) as an instant.
export const startOfDay = (day) => new Date(`${day}T00:00:00+06:00`);

export async function serializeIssues(issues, projects) {
  const byId = new Map(projects.map((p) => [p._id.toString(), p]));
  const people = await userMap(issues.flatMap((i) => [i.loggedBy, i.resolvedBy, ...i.assignees]));
  const today = businessToday();
  return issues.map((i) => {
    const project = byId.get(i.projectId.toString());
    return {
      id: i._id.toString(),
      issueId: i.issueId,
      project: { id: i.projectId.toString(), code: project?.code || null, name: project?.name || "" },
      title: i.title,
      description: i.description,
      category: i.category,
      severity: i.severity,
      status: i.status,
      tags: i.tags || [],
      dueDate: i.dueDate || null,
      overdue: Boolean(i.dueDate && i.dueDate < today && isOpenStatus(i.status)),
      assignees: i.assignees.map((id) => people.get(id.toString())).filter(Boolean),
      loggedBy: people.get(i.loggedBy.toString()) || null,
      loggedAt: i.loggedAt,
      resolvedAt: i.resolvedAt,
      resolvedBy: i.resolvedBy ? people.get(i.resolvedBy.toString()) || null : null,
      resolutionNote: i.resolutionNote || "",
      updatedAt: i.updatedAt,
    };
  });
}

function parseAssignees(value, project) {
  const allowed = new Set(projectPeople(project).map(String));
  const ids = parseIds(value, "assignee", 20);
  if (ids.some((id) => !allowed.has(id.toString()))) throw new HttpError(400, "Assignees must be members of the project.");
  return ids;
}

const csv = (value, label, allowed) => String(value).split(",").map((v) => parseEnum(v, label, allowed));

// Every filter runs inside the projects the caller may see.
async function issueQuery(user, query) {
  const scope = query.projectId
    ? [await findProject(user, parseId(query.projectId, "project id"))]
    : await Project.find({ $and: [projectFilter(user), { archivedAt: null }] }).lean();
  const me = parseId(user.id);
  const today = businessToday();
  const and = [{ projectId: { $in: scope.map((p) => p._id) }, deletedAt: null }];
  if (query.status === "open") and.push({ status: { $in: OPEN_STATUSES } });
  else if (query.status) and.push({ status: { $in: csv(query.status, "status", ISSUE_STATUS) } });
  if (query.severity) and.push({ severity: { $in: csv(query.severity, "severity", SEVERITY) } });
  if (query.category) and.push({ category: { $in: csv(query.category, "category", ISSUE_CATEGORIES) } });
  if (query.scope) {
    const scopes = { logged: { loggedBy: me }, assigned: { assignees: me }, mine: { $or: [{ loggedBy: me }, { assignees: me }] } };
    parseEnum(query.scope, "scope", scopes);
    and.push(scopes[query.scope]);
  }
  if (query.due) {
    const overdue = { dueDate: { $ne: null, $lt: today }, status: { $in: OPEN_STATUSES } };
    const dues = { overdue, today: { dueDate: today }, now: { $or: [overdue, { dueDate: today }] } };
    parseEnum(query.due, "due filter", dues);
    and.push(dues[query.due]);
  }
  if (query.from) and.push({ loggedAt: { $gte: startOfDay(parseDate(query.from, "from date")) } });
  if (query.to) and.push({ loggedAt: { $lt: startOfDay(addDays(parseDate(query.to, "to date"), 1)) } });
  if (query.q) {
    const text = new RegExp(parseText(query.q, "Search", { max: 100 }).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    and.push({ $or: [{ title: text }, { issueId: text }] });
  }
  return { filter: { $and: and }, scope };
}

export async function listIssues({ user, query }) {
  const { page, limit, skip } = parsePage(query);
  const { filter, scope } = await issueQuery(user, query);
  const [issues, total] = await Promise.all([
    Issue.find(filter).sort({ loggedAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    Issue.countDocuments(filter),
  ]);
  return json({ issues: await serializeIssues(issues, scope), total, page, limit });
}

// Loads an issue with its project, checking access through the project.
export async function findIssue(user, rawId, session) {
  const issue = await Issue.findOne({ _id: parseId(rawId), deletedAt: null }).session(session ?? null).lean();
  if (!issue) throw new HttpError(404, "Issue not found.");
  try {
    return { issue, project: await findProject(user, issue.projectId, { session }) };
  } catch (error) {
    if (error.status === 404) throw new HttpError(404, "Issue not found.");
    throw error;
  }
}

const touch = (project, session) => Project.updateOne({ _id: project._id }, { $set: { updatedAt: new Date() } }, { session });

export async function createIssue({ request, user, params, body }) {
  const project = await findProject(user, parseId(params.id));
  assertNotArchived(project);
  const fields = {
    title: parseText(body.title, "Title", { max: 200, required: true }),
    description: parseText(body.description, "Description", { max: 5000 }),
    category: parseEnum(body.category ?? "bug", "category", ISSUE_CATEGORIES),
    severity: parseEnum(body.severity ?? "medium", "severity", SEVERITY),
    assignees: parseAssignees(body.assignees ?? [], project),
    tags: parseTags(body.tags ?? []),
    dueDate: parseDate(body.dueDate),
  };
  const issueId = await nextIssueId(project);
  const at = new Date();
  const issue = await inTransaction(async (session) => {
    // Who and when come from the server, never from the request.
    const [created] = await Issue.create([{ ...fields, issueId, projectId: project._id, status: "open", loggedBy: user.id, loggedAt: at }], { session });
    await IssueHistory.create([{ issueId: created._id, field: "created", old: null, new: issueId, by: user.id, at }], { session });
    await audit(request, user, "issue.create", "issue", { id: created._id, label: issueId, changes: diff({}, fields) }, session);
    await touch(project, session);
    return created.toObject();
  });
  const [data] = await serializeIssues([issue], [await Project.findById(project._id).lean()]);
  return json({ issue: data }, 201);
}

export async function getIssue({ user, params }) {
  const { issue, project } = await findIssue(user, params.id);
  const [data] = await serializeIssues([issue], [project]);
  return json({ issue: data, attachments: await listAttachments(issue._id) });
}

export async function updateIssue({ request, user, params, body }) {
  const result = await inTransaction(async (session) => {
    const { issue: before, project } = await findIssue(user, params.id, session);
    assertNotArchived(project);
    const updates = {};
    if (body.title !== undefined) updates.title = parseText(body.title, "Title", { max: 200, required: true });
    if (body.description !== undefined) updates.description = parseText(body.description, "Description", { max: 5000 });
    if (body.category !== undefined) updates.category = parseEnum(body.category, "category", ISSUE_CATEGORIES);
    if (body.severity !== undefined) updates.severity = parseEnum(body.severity, "severity", SEVERITY);
    if (body.assignees !== undefined) updates.assignees = parseAssignees(body.assignees, project);
    if (body.tags !== undefined) updates.tags = parseTags(body.tags);
    if (body.dueDate !== undefined) updates.dueDate = parseDate(body.dueDate);
    if (body.resolutionNote !== undefined) updates.resolutionNote = parseText(body.resolutionNote, "Resolution note", { max: 2000 });
    if (body.status !== undefined) {
      const status = parseEnum(body.status, "status", ISSUE_STATUS);
      if (status !== before.status && !ISSUE_STATUS[before.status].next.includes(status))
        throw new HttpError(409, `An issue cannot go from ${ISSUE_STATUS[before.status].label} to ${ISSUE_STATUS[status].label}.`);
      updates.status = status;
    }

    const changes = diff(before, updates);
    if (!changes.length) return { issue: before, project };
    const at = new Date();
    const derived = {};
    if (updates.status && updates.status !== before.status) {
      if (isOpenStatus(updates.status)) Object.assign(derived, { resolvedAt: null, resolvedBy: null });
      else if (updates.status === "resolved") Object.assign(derived, { resolvedAt: at, resolvedBy: user.id });
    }
    const after = await Issue.findByIdAndUpdate(before._id, { $set: { ...updates, ...derived } }, { returnDocument: "after", session, lean: true });
    await IssueHistory.insertMany(changes.map((c) => ({ ...c, issueId: before._id, by: user.id, at })), { session });
    await audit(request, user, "issue.update", "issue", { id: before._id, label: before.issueId, changes }, session);
    await touch(project, session);
    return { issue: after, project };
  });
  const [data] = await serializeIssues([result.issue], [result.project]);
  return json({ issue: data });
}

// Soft delete: the record stays, hidden from every list.
export async function deleteIssue({ request, user, params, body }) {
  const { issue } = await findIssue(user, params.id);
  if (!isAdmin(user)) throw new HttpError(403, "Only an Admin can delete an issue.");
  const reason = parseText(body.reason, "Reason", { max: 500, required: true });
  const at = new Date();
  await inTransaction(async (session) => {
    const { modifiedCount } = await Issue.updateOne({ _id: issue._id, deletedAt: null }, { $set: { deletedAt: at, deletedBy: user.id, deleteReason: reason } }, { session });
    if (!modifiedCount) throw new HttpError(404, "Issue not found.");
    await IssueHistory.create([{ issueId: issue._id, field: "deleted", old: null, new: reason, by: user.id, at }], { session });
    await audit(request, user, "issue.delete", "issue", { id: issue._id, label: issue.issueId, changes: [{ field: "reason", old: null, new: reason }] }, session);
  });
  return json({ message: "Issue deleted." });
}

export async function issueHistory({ user, params }) {
  const { issue } = await findIssue(user, params.id);
  const entries = await IssueHistory.find({ issueId: issue._id }).sort({ at: 1, _id: 1 }).lean();
  const idsIn = (value) => (Array.isArray(value) ? value.filter((v) => /^[0-9a-f]{24}$/.test(v)) : []);
  const assigned = entries.filter((e) => e.field === "assignees").flatMap((e) => [...idsIn(e.old), ...idsIn(e.new)]);
  const people = await userMap([...entries.map((e) => e.by), ...assigned]);
  const names = (value) => (Array.isArray(value) ? value.map((id) => people.get(id)?.name || "Unknown") : value);
  return json({
    entries: entries.map((e) => ({
      id: e._id.toString(), field: e.field, at: e.at, by: people.get(e.by.toString()) || null,
      old: e.field === "assignees" ? names(e.old) : e.old,
      new: e.field === "assignees" ? names(e.new) : e.new,
    })),
  });
}

// Sidebar badges.
export async function navCounts({ user }) {
  const mine = await issueQuery(user, { scope: "mine", status: "open" });
  const due = await issueQuery(user, { due: "now", status: "open", ...(!isAdmin(user) && { scope: "mine" }) });
  const [myOpen, dueNow] = await Promise.all([Issue.countDocuments(mine.filter), Issue.countDocuments(due.filter)]);
  return json({ myOpen, dueNow });
}
