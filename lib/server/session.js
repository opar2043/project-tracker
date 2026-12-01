import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { LOGIN_ENABLED } from "../config.js";
import { normalizeRole } from "../domain.js";
import { connectDB } from "./db.js";
import { getDefaultUser } from "./defaultUser.js";
import { User } from "./models.js";
import { HttpError } from "./validate.js";

export const cookieName = () => process.env.COOKIE_NAME || "pt_token";

export const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set.");
  if (
    process.env.NODE_ENV === "production" &&
    value === "change_me_to_a_long_random_string"
  )
    throw new Error("Replace the placeholder JWT_SECRET before deploying.");
  return value;
}

// Sets the cookie and token to the same lifetime.
export function setSession(response, user) {
  const token = jwt.sign(
    { id: user._id.toString(), v: user.sessionVersion || 0 },
    secret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
  const { iat, exp } = jwt.decode(token);
  response.cookies.set(cookieName(), token, {
    ...cookieOptions(),
    maxAge: exp - iat,
  });
}

export function clearSession(response) {
  response.cookies.set(cookieName(), "", { ...cookieOptions(), maxAge: 0 });
}

export function sessionUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: normalizeRole(user.role),
    designation: user.designation || "",
    department: user.department || "",
    mustChangePassword: LOGIN_ENABLED && Boolean(user.mustChangePassword),
  };
}

export async function getSessionUser(request) {
  if (!LOGIN_ENABLED) return sessionUser(await getDefaultUser());

  const token = request.cookies.get(cookieName())?.value;
  if (!token) throw new HttpError(401, "Please log in.");

  const key = secret();
  let id;
  let version;
  try {
    const payload = jwt.verify(token, key);
    id = new mongoose.Types.ObjectId(payload.id);
    version = payload.v || 0;
  } catch {
    throw new HttpError(401, "Invalid or expired session.");
  }

  await connectDB();
  const user = await User.findById(id).lean();
  if (!user || !user.isActive) throw new HttpError(401, "Account unavailable.");
  if ((user.sessionVersion || 0) !== version)
    throw new HttpError(401, "Invalid or expired session.");
  return sessionUser(user);
}
