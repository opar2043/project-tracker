import { connectDB } from "./db.js";
import { json } from "./handle.js";
import {
  HttpError,
  PROJECT_STATUSES,
  parseDate,
  parseEnum,
  parseId,
  parseText,
} from "./validate.js";
import {
  canManage,
  findProject,
  projectFilter,
  projectPeople,
  userMap,
} from "./access.js";
import { serializeTasks } from "./task.js";

async function parseMembers(value, ownerId) {
  if (!Array.isArray(value) || value.length > 100)
    throw new HttpError(400, "Members must be a list of user ids.");
  const unique = [...new Set(value.map(String))].filter(
    (id) => id !== ownerId.toString(),
  );
  const ids = unique.map((id) => parseId(id, "member id"));
  const found = await (await connectDB())
    .collection("users")
    .countDocuments({ _id: { $in: ids } });
  if (found !== ids.length)
    throw new HttpError(400, "One or more members do not exist.");
  return ids;
}

export async function serializeProjects(projects, user) {
  const db = await connectDB();
  const [people, counts] = await Promise.all([
    userMap(projects.flatMap(projectPeople)),
    db
      .collection("tasks")
      .aggregate([
        { $match: { projectId: { $in: projects.map((p) => p._id) } } },
        {
          $group: {
            _id: "$projectId",
            total: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
          },
        },
      ])
      .toArray(),
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));
  return projects.map((p) => {
    const count = countMap.get(p._id.toString());
    return {
      id: p._id.toString(),
      name: p.name,
      description: p.description,
      status: p.status,
      dueDate: p.dueDate,
      owner: people.get(p.ownerId.toString()) || null,
      members: (p.memberIds || [])
        .map((id) => people.get(id.toString()))
        .filter(Boolean),
      taskCount: count?.total || 0,
      doneCount: count?.done || 0,
      canManage: canManage(user, p),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  });
}

export async function listProjects(req) {
  const projects = await (await connectDB())
    .collection("projects")
    .find(projectFilter(req.user))
    .sort({ updatedAt: -1 })
    .toArray();
  return json({ projects: await serializeProjects(projects, req.user) });
}

export async function createProject(req) {
  const ownerId = parseId(req.user.id);
  const now = new Date();
  const project = {
    name: parseText(req.body.name, "Name", { max: 100, required: true }),
    description: parseText(req.body.description, "Description", { max: 2000 }),
    status: parseEnum(req.body.status ?? "active", "status", PROJECT_STATUSES),
    dueDate: parseDate(req.body.dueDate),
    ownerId,
    memberIds: await parseMembers(req.body.memberIds ?? [], ownerId),
    createdAt: now,
    updatedAt: now,
  };
  await (await connectDB()).collection("projects").insertOne(project);
  const [data] = await serializeProjects([project], req.user);
  return json({ project: data }, 201);
}

export async function getProject(req) {
  const project = await findProject(req.user, parseId(req.params.id));
  const tasks = await (await connectDB())
    .collection("tasks")
    .find({ projectId: project._id })
    .sort({ createdAt: 1 })
    .toArray();
  const [data] = await serializeProjects([project], req.user);
  return json({
    project: data,
    tasks: await serializeTasks(tasks, [project]),
  });
}

export async function updateProject(req) {
  const project = await findProject(req.user, parseId(req.params.id));
  if (!canManage(req.user, project))
    throw new HttpError(403, "Only the project owner can edit this project.");

  const { body } = req;
  const updates = { updatedAt: new Date() };
  if (body.name !== undefined)
    updates.name = parseText(body.name, "Name", { max: 100, required: true });
  if (body.description !== undefined)
    updates.description = parseText(body.description, "Description", {
      max: 2000,
    });
  if (body.status !== undefined)
    updates.status = parseEnum(body.status, "status", PROJECT_STATUSES);
  if (body.dueDate !== undefined) updates.dueDate = parseDate(body.dueDate);
  if (body.memberIds !== undefined)
    updates.memberIds = await parseMembers(body.memberIds, project.ownerId);

  const db = await connectDB();
  const result = await db
    .collection("projects")
    .findOneAndUpdate(
      { _id: project._id },
      { $set: updates },
      { returnDocument: "after" },
    );
  if (!result) throw new HttpError(404, "Project not found.");

  // People who left the project can no longer hold its tasks.
  if (updates.memberIds)
    await db.collection("tasks").updateMany(
      {
        projectId: project._id,
        assigneeId: { $nin: [null, ...projectPeople(result)] },
      },
      { $set: { assigneeId: null, updatedAt: new Date() } },
    );

  const [data] = await serializeProjects([result], req.user);
  return json({ project: data });
}

export async function deleteProject(req) {
  const project = await findProject(req.user, parseId(req.params.id));
  if (!canManage(req.user, project))
    throw new HttpError(403, "Only the project owner can delete this project.");
  const db = await connectDB();
  await db.collection("projects").deleteOne({ _id: project._id });
  await db.collection("tasks").deleteMany({ projectId: project._id });
  return json({ message: "Project deleted." });
}
