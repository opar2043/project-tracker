import { PROJECT_ROLES, PROJECT_STATUS } from "../domain.js";
import { assertNotArchived, canManage, findProject, projectFilter, projectMembers, projectPeople, userMap } from "./access.js";
import { audit, diff } from "./audit.js";
import { nextProjectCode } from "./counters.js";
import { inTransaction } from "./db.js";
import { json } from "./handle.js";
import { issueMetrics, projectHealth } from "./metrics.js";
import { AssignmentHistory, Issue, IssueHistory, Project, User } from "./models.js";
import { HttpError, businessToday, parseDate, parseEnum, parseId, parseText } from "./validate.js";

// Accepts [{ userId, role }]. The owner is never also a member.
async function parseMembers(value, ownerId, existing = []) {
  if (!Array.isArray(value) || value.length > 100) throw new HttpError(400, "Members must be a list.");
  const members = new Map();
  for (const item of value) {
    const userId = parseId(item?.userId, "member id");
    if (userId.equals(ownerId)) continue;
    members.set(userId.toString(), { userId, role: parseEnum(item.role ?? "member", "project role", PROJECT_ROLES) });
  }
  const before = new Map(existing.map((m) => [m.userId.toString(), m]));
  const added = [...members.values()].filter((m) => !before.has(m.userId.toString())).map((m) => m.userId);
  const found = await User.countDocuments({ _id: { $in: added }, isActive: true });
  if (found !== added.length) throw new HttpError(400, "One or more members do not exist or are inactive.");
  const now = new Date();
  return [...members.values()].map((m) => ({ ...m, addedAt: before.get(m.userId.toString())?.addedAt || now }));
}

function memberChanges(before, after) {
  const old = new Map(before.map((m) => [m.userId.toString(), m]));
  const next = new Map(after.map((m) => [m.userId.toString(), m]));
  return [
    ...after.filter((m) => !old.has(m.userId.toString())).map((m) => ({ userId: m.userId, action: "added", role: m.role })),
    ...before.filter((m) => !next.has(m.userId.toString())).map((m) => ({ userId: m.userId, action: "removed", role: m.role })),
    ...after.filter((m) => old.has(m.userId.toString()) && old.get(m.userId.toString()).role !== m.role).map((m) => ({ userId: m.userId, action: "role_changed", role: m.role })),
  ];
}

async function recordMembers(project, changes, user, session) {
  if (!changes.length) return;
  const at = new Date();
  await AssignmentHistory.insertMany(changes.map((c) => ({ ...c, projectId: project._id, by: user.id, at })), { session });
}

const checkDates = (start, end) => {
  if (start && end && start > end) throw new HttpError(400, "The planned end must be after the start date.");
};

export async function serializeProjects(projects, user) {
  const [people, metrics] = await Promise.all([
    userMap(projects.flatMap(projectPeople)),
    issueMetrics(projects.map((p) => p._id)),
  ]);
  return projects.map((p) => ({
    id: p._id.toString(),
    code: p.code || null,
    name: p.name,
    description: p.description || "",
    client: p.client || "",
    department: p.department || "",
    status: p.status,
    startDate: p.startDate || null,
    dueDate: p.dueDate || null,
    actualEnd: p.actualEnd || null,
    archivedAt: p.archivedAt || null,
    owner: people.get(p.ownerId.toString()) || null,
    members: projectMembers(p)
      .map((m) => ({ ...people.get(m.userId.toString()), role: m.role }))
      .filter((m) => m.id),
    canManage: canManage(user, p),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    ...projectHealth(p, metrics.get(p._id.toString())),
  }));
}

export async function listProjects({ user, query }) {
  const archived = query.view === "archived" ? { $ne: null } : null;
  const projects = await Project.find({ $and: [projectFilter(user), { archivedAt: archived }] }).sort({ updatedAt: -1 }).lean();
  return json({ projects: await serializeProjects(projects, user) });
}

export async function createProject({ request, user, body }) {
  const ownerId = parseId(user.id);
  const fields = {
    name: parseText(body.name, "Name", { max: 100, required: true }),
    description: parseText(body.description, "Description", { max: 2000 }),
    client: parseText(body.client, "Client", { max: 100 }),
    department: parseText(body.department, "Department", { max: 80 }),
    status: parseEnum(body.status ?? "active", "status", PROJECT_STATUS),
    startDate: parseDate(body.startDate, "start date"),
    dueDate: parseDate(body.dueDate, "planned end"),
  };
  checkDates(fields.startDate, fields.dueDate);
  const members = await parseMembers(body.members ?? [], ownerId);
  const code = await nextProjectCode();
  const project = await inTransaction(async (session) => {
    const [created] = await Project.create([{
      ...fields, code, ownerId, members,
      actualEnd: fields.status === "completed" ? businessToday() : null,
    }], { session });
    await recordMembers(created, memberChanges([], members), user, session);
    await audit(request, user, "project.create", "project", { id: created._id, label: code, changes: diff({}, fields) }, session);
    return created.toObject();
  });
  const [data] = await serializeProjects([project], user);
  return json({ project: data }, 201);
}

export async function getProject({ user, params }) {
  const project = await findProject(user, parseId(params.id));
  const [data] = await serializeProjects([project], user);
  return json({ project: data });
}

// A removed member keeps no issues, and each change is on the issue's record.
async function unassign(project, userIds, user, session) {
  const issues = await Issue.find({ projectId: project._id, assignees: { $in: userIds }, deletedAt: null }).session(session ?? null).lean();
  if (!issues.length) return;
  const gone = new Set(userIds.map(String));
  const at = new Date();
  await IssueHistory.insertMany(issues.map((issue) => ({
    issueId: issue._id, field: "assignees", by: user.id, at,
    old: issue.assignees.map(String), new: issue.assignees.map(String).filter((id) => !gone.has(id)),
  })), { session });
  await Issue.updateMany({ _id: { $in: issues.map((i) => i._id) } }, { $pull: { assignees: { $in: userIds } } }, { session });
}

export async function updateProject({ request, user, params, body }) {
  const id = parseId(params.id);
  const project = await inTransaction(async (session) => {
    const before = await findProject(user, id, { session });
    if (!canManage(user, before)) throw new HttpError(403, "Only the project owner, a Project Manager or an Admin can edit this project.");
    assertNotArchived(before);

    const updates = {};
    if (body.name !== undefined) updates.name = parseText(body.name, "Name", { max: 100, required: true });
    if (body.description !== undefined) updates.description = parseText(body.description, "Description", { max: 2000 });
    if (body.client !== undefined) updates.client = parseText(body.client, "Client", { max: 100 });
    if (body.department !== undefined) updates.department = parseText(body.department, "Department", { max: 80 });
    if (body.startDate !== undefined) updates.startDate = parseDate(body.startDate, "start date");
    if (body.dueDate !== undefined) updates.dueDate = parseDate(body.dueDate, "planned end");
    const merged = { ...before, ...updates };
    checkDates(merged.startDate, merged.dueDate);
    if (body.status !== undefined) {
      updates.status = parseEnum(body.status, "status", PROJECT_STATUS);
      if (updates.status !== before.status) updates.actualEnd = updates.status === "completed" ? businessToday() : null;
    }

    let changedMembers = [];
    const write = { $set: updates };
    if (body.members !== undefined) {
      const current = projectMembers(before);
      updates.members = await parseMembers(body.members, before.ownerId, current);
      changedMembers = memberChanges(current, updates.members);
      write.$unset = { memberIds: 1 };
    }

    const after = await Project.findByIdAndUpdate(id, write, { returnDocument: "after", session, lean: true });
    await recordMembers(after, changedMembers, user, session);
    const removed = changedMembers.filter((c) => c.action === "removed").map((c) => c.userId);
    if (removed.length) await unassign(after, removed, user, session);

    const fields = { ...updates };
    delete fields.members;
    const changes = diff(before, fields);
    for (const c of changedMembers) changes.push({ field: `member.${c.action}`, old: null, new: `${c.userId} (${c.role})` });
    if (changes.length) await audit(request, user, "project.update", "project", { id, label: after.code || after.name, changes }, session);
    return after;
  });
  const [data] = await serializeProjects([project], user);
  return json({ project: data });
}

// Projects are archived, never deleted, so their issues and history survive.
export async function archiveProject({ request, user, params, body }) {
  const id = parseId(params.id);
  if (typeof body.archived !== "boolean") throw new HttpError(400, "archived must be true or false.");
  const project = await findProject(user, id);
  if (!canManage(user, project)) throw new HttpError(403, "Only the project owner, a Project Manager or an Admin can archive this project.");
  const after = await Project.findByIdAndUpdate(id, { $set: { archivedAt: body.archived ? new Date() : null } }, { returnDocument: "after", lean: true });
  await audit(request, user, body.archived ? "project.archive" : "project.restore", "project", { id, label: after.code || after.name });
  const [data] = await serializeProjects([after], user);
  return json({ project: data });
}

export async function assignmentHistory({ user, params }) {
  const project = await findProject(user, parseId(params.id));
  const entries = await AssignmentHistory.find({ projectId: project._id }).sort({ at: -1 }).limit(500).lean();
  const people = await userMap(entries.flatMap((e) => [e.userId, e.by]));
  return json({
    entries: entries.map((e) => ({
      id: e._id.toString(), action: e.action, role: e.role, at: e.at,
      user: people.get(e.userId.toString()) || null, by: people.get(e.by.toString()) || null,
    })),
  });
}
