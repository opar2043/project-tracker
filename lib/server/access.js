import { ADMIN_ROLE } from "../domain.js";
import { Project, User } from "./models.js";
import { HttpError, parseId } from "./validate.js";

export const isAdmin = (user) => user.role === ADMIN_ROLE;

// Members as [{ userId, role }], from either storage format.
export function projectMembers(project) {
  return project.members ?? (project.memberIds || []).map((userId) => ({ userId, role: "member" }));
}

export const projectPeople = (project) => [project.ownerId, ...projectMembers(project).map((m) => m.userId)];

// Admins see every project; everyone else sees projects they created or joined.
export function projectFilter(user) {
  if (isAdmin(user)) return {};
  const id = parseId(user.id);
  return {
    $or: [
      { ownerId: id },
      { "members.userId": id },
      // The old list counts only until the project is moved to `members`.
      { memberIds: id, members: { $exists: false } },
    ],
  };
}

export const isManager = (user, project) =>
  project.ownerId.toString() === user.id ||
  projectMembers(project).some((m) => m.role === "pm" && m.userId.toString() === user.id);

export const canManage = (user, project) => isAdmin(user) || isManager(user, project);

// 404 rather than 403, so project ids cannot be probed.
export async function findProject(user, id, { session } = {}) {
  const project = await Project.findOne({ $and: [{ _id: id }, projectFilter(user)] }).session(session ?? null).lean();
  if (!project) throw new HttpError(404, "Project not found.");
  return project;
}

export function assertNotArchived(project) {
  if (project.archivedAt) throw new HttpError(409, "This project is archived. Restore it to make changes.");
}

export async function userMap(ids) {
  const unique = [...new Map(ids.filter(Boolean).map((i) => [i.toString(), i])).values()];
  if (!unique.length) return new Map();
  const users = await User.find({ _id: { $in: unique } }, "name").lean();
  return new Map(users.map((u) => [u._id.toString(), { id: u._id.toString(), name: u.name }]));
}
