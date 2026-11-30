import bcrypt from "bcryptjs";
import { LOGIN_ENABLED } from "../config.js";
import { connectDB } from "./db.js";
import { unusablePassword } from "./defaultUser.js";
import { json } from "./handle.js";
import {
  HttpError,
  parseEmail,
  parseEnum,
  parseId,
  parsePassword,
  parseText,
} from "./validate.js";

// With login off, anyone can call these endpoints, so they must not be able to
// plant a password or role that would work once login is turned on again.
const ROLES = ["admin", "superadmin"];

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listUsers(req) {
  const users = await (await connectDB())
    .collection("users")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
  return json({ users: users.map(publicUser) });
}

// Names only, for member and assignee pickers; open to every signed-in user.
export async function listUserOptions(req) {
  const users = await (await connectDB())
    .collection("users")
    .find({ isActive: true }, { projection: { name: 1 } })
    .sort({ name: 1 })
    .toArray();
  return json({
    users: users.map((u) => ({ id: u._id.toString(), name: u.name })),
  });
}

export async function createUser(req) {
  const { body } = req;
  const name = parseText(body.name, "Name", { max: 80, required: true });
  const email = parseEmail(body.email);
  const password = LOGIN_ENABLED
    ? await bcrypt.hash(parsePassword(body.password), 12)
    : await unusablePassword();
  const role = LOGIN_ENABLED
    ? parseEnum(body.role ?? "admin", "role", ROLES)
    : "admin";

  const now = new Date();
  const user = {
    name,
    email,
    password,
    role,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
  await (await connectDB()).collection("users").insertOne(user);
  return json({ user: publicUser(user) }, 201);
}

export async function updateUser(req) {
  const { body } = req;
  const id = parseId(req.params.id, "user id");
  const isSelf = req.user.id === id.toString();

  const updates = { updatedAt: new Date() };
  if (body.name !== undefined)
    updates.name = parseText(body.name, "Name", { max: 80, required: true });
  if (body.email !== undefined) updates.email = parseEmail(body.email);
  if (LOGIN_ENABLED && body.role !== undefined) {
    updates.role = parseEnum(body.role, "role", ROLES);
    if (isSelf && updates.role !== req.user.role)
      throw new HttpError(400, "You cannot change your own role.");
  }
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean")
      throw new HttpError(400, "isActive must be true or false.");
    if (isSelf && !body.isActive)
      throw new HttpError(400, "You cannot deactivate your own account.");
    updates.isActive = body.isActive;
  }
  if (LOGIN_ENABLED && body.password !== undefined)
    updates.password = await bcrypt.hash(parsePassword(body.password), 12);

  const result = await (await connectDB())
    .collection("users")
    .findOneAndUpdate(
      { _id: id },
      { $set: updates },
      { returnDocument: "after" },
    );
  if (!result) throw new HttpError(404, "User not found.");
  return json({ user: publicUser(result) });
}

export async function deleteUser(req) {
  const id = parseId(req.params.id, "user id");
  if (req.user.id === id.toString())
    throw new HttpError(400, "You cannot delete your own account.");
  const db = await connectDB();
  const result = await db.collection("users").deleteOne({ _id: id });
  if (!result.deletedCount) throw new HttpError(404, "User not found.");

  // Hand over their projects and release their tasks so nothing is orphaned.
  const newOwner = parseId(req.user.id);
  const projects = db.collection("projects");
  await projects.updateMany({ memberIds: id }, { $pull: { memberIds: id } });
  await projects.updateMany(
    { ownerId: id },
    { $set: { ownerId: newOwner }, $pull: { memberIds: newOwner } },
  );
  await db
    .collection("tasks")
    .updateMany({ assigneeId: id }, { $set: { assigneeId: null } });
  return json({ message: "User deleted." });
}
