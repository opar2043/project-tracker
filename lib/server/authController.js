import bcrypt from "bcryptjs";
import { LOGIN_ENABLED } from "../config.js";
import { LOCKOUT } from "../domain.js";
import { audit } from "./audit.js";
import { connectDB } from "./db.js";
import { migrationPending } from "./migrationStatus.js";
import { json } from "./handle.js";
import { User } from "./models.js";
import { limitLogin, limitPasswordChange } from "./rateLimit.js";
import { clearSession, getSessionUser, sessionUser, setSession } from "./session.js";
import { HttpError, parsePassword, parseText } from "./validate.js";

const requireLogin = () => {
  if (!LOGIN_ENABLED) throw new HttpError(404, "Login is turned off.");
};
const tooMany = () => new HttpError(429, "Too many login attempts. Try again later.");

// Compared against when the email is unknown, so timing reveals nothing.
const dummyHash = bcrypt.hashSync("no such user", 12);

async function lock(id) {
  await User.updateOne({ _id: id }, {
    $set: { failedAttempts: 0, lockedUntil: new Date(Date.now() + LOCKOUT.minutes * 60000) },
  });
}

export async function login({ request, body }) {
  requireLogin();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password)
    throw new HttpError(400, "Email and password are required.");
  await limitLogin(request);

  await connectDB();
  const known = await User.findOne({ email }).lean();
  if (!known) {
    await bcrypt.compare(password, dummyHash);
    throw new HttpError(401, "Invalid email or password.");
  }

  // Count the attempt before checking it, so parallel guesses cannot slip past.
  const user = await User.findOneAndUpdate(
    { _id: known._id, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: new Date() } }] },
    { $inc: { failedAttempts: 1 } },
    { returnDocument: "after", lean: true, timestamps: false },
  );
  if (!user) throw tooMany();
  if (user.failedAttempts > LOCKOUT.attempts) {
    await lock(user._id);
    throw tooMany();
  }
  if (!(await bcrypt.compare(password, user.password))) {
    if (user.failedAttempts === LOCKOUT.attempts) await lock(user._id);
    await audit(request, user, "login.failed", "user", { id: user._id, label: user.email });
    throw new HttpError(401, "Invalid email or password.");
  }
  if (!user.isActive) throw new HttpError(401, "This account is inactive.");

  await User.updateOne({ _id: user._id }, {
    $set: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  }, { timestamps: false });
  await audit(request, user, "login", "user", { id: user._id, label: user.email });
  const response = json({ user: sessionUser(user) });
  setSession(response, user);
  return response;
}

export async function logout({ request }) {
  // Logging out must work even when the session is already dead.
  if (LOGIN_ENABLED) {
    const user = await getSessionUser(request).catch(() => null);
    if (user) await audit(request, user, "logout", "user", { id: user.id, label: user.email });
  }
  const response = json({ message: "Logged out." });
  clearSession(response);
  return response;
}

export async function me({ user }) {
  return json({ user, migrationPending: user.mustChangePassword ? false : await migrationPending(user) });
}

export async function changePassword({ request, user, body }) {
  requireLogin();
  await limitPasswordChange(user.id);
  const account = await User.findById(user.id).lean();
  if (!(await bcrypt.compare(String(body.currentPassword || ""), account.password)))
    throw new HttpError(400, "Your current password is not correct.");
  const password = parsePassword(body.newPassword);
  if (await bcrypt.compare(password, account.password))
    throw new HttpError(400, "Choose a password you have not been using.");

  const updated = await User.findByIdAndUpdate(user.id, {
    $set: { password: await bcrypt.hash(password, 12), mustChangePassword: false },
    $inc: { sessionVersion: 1 },
  }, { returnDocument: "after", lean: true });
  await audit(request, user, "password.change", "user", { id: user.id, label: user.email });
  // Other devices are signed out; this one gets a fresh session.
  const response = json({ user: sessionUser(updated) });
  setSession(response, updated);
  return response;
}

export async function updateProfile({ request, user, body }) {
  const updates = {};
  if (body.name !== undefined) updates.name = parseText(body.name, "Name", { max: 80, required: true });
  if (body.designation !== undefined) updates.designation = parseText(body.designation, "Designation", { max: 80 });
  if (body.department !== undefined) updates.department = parseText(body.department, "Department", { max: 80 });
  const updated = await User.findByIdAndUpdate(user.id, { $set: updates }, { returnDocument: "after", lean: true });
  await audit(request, user, "profile.update", "user", { id: user.id, label: user.email });
  return json({ user: sessionUser(updated) });
}
