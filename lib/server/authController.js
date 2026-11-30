import bcrypt from "bcryptjs";
import { LOGIN_ENABLED } from "../config.js";
import { connectDB } from "./db.js";
import { json } from "./handle.js";
import { limitLogin } from "./rateLimit.js";
import { clearSession, setSession } from "./session.js";
import { HttpError } from "./validate.js";

export async function login({ request, body }) {
  if (!LOGIN_ENABLED) throw new HttpError(404, "Login is turned off.");
  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  const password = String(body.password || "");
  if (!email || !password)
    throw new HttpError(400, "Email and password are required.");
  await limitLogin(request, email);

  const db = await connectDB();
  const user = await db.collection("users").findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password)))
    throw new HttpError(401, "Invalid email or password.");
  if (!user.isActive) throw new HttpError(401, "This account is inactive.");

  const id = user._id.toString();
  const response = json({
    user: { id, name: user.name, email: user.email, role: user.role },
  });
  setSession(response, id);
  return response;
}

export function logout() {
  const response = json({ message: "Logged out." });
  clearSession(response);
  return response;
}

export function me({ user }) {
  return json({ user });
}
