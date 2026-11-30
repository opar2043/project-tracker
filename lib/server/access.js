import { connectDB } from "./db.js";
import { HttpError, parseId } from "./validate.js";

export const isSuperAdmin = (user) => user.role === "superadmin";

// Superadmins see every project; everyone else sees projects they own or joined.
export function projectFilter(user) {
  if (isSuperAdmin(user)) return {};
  const id = parseId(user.id);
  return { $or: [{ ownerId: id }, { memberIds: id }] };
}

export function canManage(user, project) {
  return isSuperAdmin(user) || project.ownerId.toString() === user.id;
}

// 404 rather than 403, so project ids cannot be probed.
export async function findProject(user, id) {
  const project = await (await connectDB())
    .collection("projects")
    .findOne({ $and: [{ _id: id }, projectFilter(user)] });
  if (!project) throw new HttpError(404, "Project not found.");
  return project;
}

export async function accessibleProjects(user) {
  return (await connectDB()).collection("projects").find(projectFilter(user)).toArray();
}

export async function userMap(ids) {
  const unique = [...new Map(ids.filter(Boolean).map((i) => [i.toString(), i])).values()];
  const users = await (await connectDB())
    .collection("users")
    .find({ _id: { $in: unique } }, { projection: { name: 1 } })
    .toArray();
  return new Map(
    users.map((u) => [u._id.toString(), { id: u._id.toString(), name: u.name }]),
  );
}

export function projectPeople(project) {
  return [project.ownerId, ...(project.memberIds || [])];
}
