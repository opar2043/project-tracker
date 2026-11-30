import { connectDB } from "./db.js";
import { json } from "./handle.js";
import {
  HttpError,
  PRIORITIES,
  TASK_STATUSES,
  parseDate,
  parseEnum,
  parseId,
  parseText,
  requestDate,
} from "./validate.js";
import {
  accessibleProjects,
  findProject,
  projectPeople,
  userMap,
} from "./access.js";

export async function serializeTasks(tasks, projects) {
  const people = await userMap(tasks.map((t) => t.assigneeId));
  const names = new Map(projects.map((p) => [p._id.toString(), p.name]));
  return tasks.map((t) => ({
    id: t._id.toString(),
    projectId: t.projectId.toString(),
    projectName: names.get(t.projectId.toString()) || "",
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    assignee: t.assigneeId
      ? people.get(t.assigneeId.toString()) || null
      : null,
    completedAt: t.completedAt,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  }));
}

function parseAssignee(value, project) {
  if (value === null || value === undefined || value === "") return null;
  const id = parseId(value, "assignee");
  if (!projectPeople(project).some((person) => person.equals(id)))
    throw new HttpError(400, "The assignee must be a member of the project.");
  return id;
}

async function touchProject(projectId) {
  return (await connectDB())
    .collection("projects")
    .updateOne({ _id: projectId }, { $set: { updatedAt: new Date() } });
}

// Loads a task along with its project, checking access through the project.
async function findTask(user, rawId) {
  const task = await (await connectDB())
    .collection("tasks")
    .findOne({ _id: parseId(rawId) });
  if (!task) throw new HttpError(404, "Task not found.");
  try {
    return { task, project: await findProject(user, task.projectId) };
  } catch (error) {
    if (error.status === 404) throw new HttpError(404, "Task not found.");
    throw error;
  }
}

export async function createTask(req) {
  const { body } = req;
  const project = await findProject(req.user, parseId(req.params.id));
  const now = new Date();
  const status = parseEnum(body.status ?? "todo", "status", TASK_STATUSES);
  const task = {
    projectId: project._id,
    title: parseText(body.title, "Title", { max: 200, required: true }),
    description: parseText(body.description, "Description", { max: 2000 }),
    status,
    priority: parseEnum(body.priority ?? "medium", "priority", PRIORITIES),
    dueDate: parseDate(body.dueDate),
    assigneeId: parseAssignee(body.assigneeId, project),
    createdBy: parseId(req.user.id),
    completedAt: status === "done" ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  await (await connectDB()).collection("tasks").insertOne(task);
  await touchProject(project._id);
  const [data] = await serializeTasks([task], [project]);
  return json({ task: data }, 201);
}

export async function updateTask(req) {
  const { body } = req;
  const { task, project } = await findTask(req.user, req.params.id);
  const now = new Date();
  const updates = { updatedAt: now };
  if (body.title !== undefined)
    updates.title = parseText(body.title, "Title", {
      max: 200,
      required: true,
    });
  if (body.description !== undefined)
    updates.description = parseText(body.description, "Description", {
      max: 2000,
    });
  if (body.status !== undefined) {
    updates.status = parseEnum(body.status, "status", TASK_STATUSES);
    if (updates.status !== "done") updates.completedAt = null;
    else if (task.status !== "done") updates.completedAt = now;
  }
  if (body.priority !== undefined)
    updates.priority = parseEnum(body.priority, "priority", PRIORITIES);
  if (body.dueDate !== undefined) updates.dueDate = parseDate(body.dueDate);
  if (body.assigneeId !== undefined)
    updates.assigneeId = parseAssignee(body.assigneeId, project);

  const result = await (await connectDB())
    .collection("tasks")
    .findOneAndUpdate(
      { _id: task._id },
      { $set: updates },
      { returnDocument: "after" },
    );
  if (!result) throw new HttpError(404, "Task not found.");
  await touchProject(project._id);
  const [data] = await serializeTasks([result], [project]);
  return json({ task: data });
}

export async function deleteTask(req) {
  const { task, project } = await findTask(req.user, req.params.id);
  await (await connectDB()).collection("tasks").deleteOne({ _id: task._id });
  await touchProject(project._id);
  return json({ message: "Task deleted." });
}

// Overdue and due-today tasks. Tasks due today stay listed once done.
export async function todayTasks(req) {
  const date = requestDate(req);
  const projects = await accessibleProjects(req.user);
  const filter = {
    projectId: { $in: projects.map((p) => p._id) },
    $or: [
      { dueDate: date },
      { dueDate: { $ne: null, $lt: date }, status: { $ne: "done" } },
    ],
  };
  if (req.query.mine === "true") filter.assigneeId = parseId(req.user.id);
  const tasks = await (await connectDB())
    .collection("tasks")
    .find(filter)
    .sort({ dueDate: 1, createdAt: 1 })
    .toArray();
  const data = await serializeTasks(tasks, projects);
  return json({
    overdue: data.filter((t) => t.dueDate < date),
    today: data.filter((t) => t.dueDate === date),
  });
}
