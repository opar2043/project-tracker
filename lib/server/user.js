import bcrypt from "bcryptjs";
import { LOGIN_ENABLED } from "../config.js";
import { MEMBER_ROLE, USER_ROLES, normalizeRole } from "../domain.js";
import { audit, diff } from "./audit.js";
import { unusablePassword } from "./defaultUser.js";
import { json } from "./handle.js";
import { User } from "./models.js";
import { HttpError, parseEmail, parseEnum, parseId, parsePassword, parseText } from "./validate.js";

// With login off, anyone can call these endpoints, so they must not be able to
// plant a password or role that would work once login is turned on again.

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: normalizeRole(user.role),
  designation: user.designation || "",
  department: user.department || "",
  isActive: user.isActive,
  mustChangePassword: Boolean(user.mustChangePassword),
  lastLoginAt: user.lastLoginAt || null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export async function listUsers() {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  return json({ users: users.map(publicUser) });
}

// Names only, for member and assignee pickers; open to every signed-in user.
export async function listUserOptions() {
  const users = await User.find({ isActive: true }, "name").sort({ name: 1 }).lean();
  return json({ users: users.map((u) => ({ id: u._id.toString(), name: u.name })) });
}

export async function createUser({ request, user: actor, body }) {
  const fields = {
    name: parseText(body.name, "Name", { max: 80, required: true }),
    email: parseEmail(body.email),
    designation: parseText(body.designation, "Designation", { max: 80 }),
    department: parseText(body.department, "Department", { max: 80 }),
    role: LOGIN_ENABLED ? parseEnum(body.role ?? MEMBER_ROLE, "role", USER_ROLES) : MEMBER_ROLE,
  };
  const password = LOGIN_ENABLED
    ? await bcrypt.hash(parsePassword(body.password), 12)
    : await unusablePassword();
  const user = await User.create({ ...fields, password, isActive: true, mustChangePassword: true });
  await audit(request, actor, "user.create", "user", { id: user._id, label: user.email, changes: diff({}, fields) });
  return json({ user: publicUser(user) }, 201);
}

export async function updateUser({ request, user: actor, params, body }) {
  const id = parseId(params.id, "user id");
  const isSelf = actor.id === id.toString();
  const before = await User.findById(id).lean();
  if (!before) throw new HttpError(404, "User not found.");

  const updates = {};
  if (body.name !== undefined) updates.name = parseText(body.name, "Name", { max: 80, required: true });
  if (body.email !== undefined) updates.email = parseEmail(body.email);
  if (body.designation !== undefined) updates.designation = parseText(body.designation, "Designation", { max: 80 });
  if (body.department !== undefined) updates.department = parseText(body.department, "Department", { max: 80 });
  if (LOGIN_ENABLED && body.role !== undefined) {
    const role = parseEnum(body.role, "role", USER_ROLES);
    if (isSelf && role !== actor.role) throw new HttpError(400, "You cannot change your own role.");
    if (role !== normalizeRole(before.role)) updates.role = role;
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") throw new HttpError(400, "isActive must be true or false.");
    if (isSelf && !body.isActive) throw new HttpError(400, "You cannot deactivate your own account.");
    updates.isActive = body.isActive;
  }

  const changes = diff(before, updates);
  const endSessions = before.isActive && updates.isActive === false;
  const user = await User.findByIdAndUpdate(
    id,
    { $set: updates, ...(endSessions && { $inc: { sessionVersion: 1 } }) },
    { returnDocument: "after", lean: true },
  );
  if (changes.length) await audit(request, actor, "user.update", "user", { id, label: user.email, changes });
  return json({ user: publicUser(user) });
}

export async function resetPassword({ request, user: actor, params, body }) {
  if (!LOGIN_ENABLED) throw new HttpError(404, "Login is turned off.");
  const id = parseId(params.id, "user id");
  if (actor.id === id.toString()) throw new HttpError(400, "Use Change password for your own account.");
  const user = await User.findByIdAndUpdate(id, {
    $set: {
      password: await bcrypt.hash(parsePassword(body.password), 12),
      mustChangePassword: true,
      failedAttempts: 0,
      lockedUntil: null,
    },
    $inc: { sessionVersion: 1 },
  }, { returnDocument: "after", lean: true });
  if (!user) throw new HttpError(404, "User not found.");
  await audit(request, actor, "password.reset", "user", { id, label: user.email });
  return json({ user: publicUser(user) });
}
