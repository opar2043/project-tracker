import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { LOGIN_ENABLED } from "../config.js";
import { connectDB } from "./db.js";
import { getDefaultUser } from "./defaultUser.js";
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
export function setSession(response, userId) {
  const token = jwt.sign({ id: userId }, secret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
  const { iat, exp } = jwt.decode(token);
  response.cookies.set(cookieName(), token, {
    ...cookieOptions(),
    maxAge: exp - iat,
  });
}

export function clearSession(response) {
  response.cookies.set(cookieName(), "", { ...cookieOptions(), maxAge: 0 });
}

function sessionUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function getSessionUser(request) {
  if (!LOGIN_ENABLED) return sessionUser(await getDefaultUser());

  const token = request.cookies.get(cookieName())?.value;
  if (!token) throw new HttpError(401, "Please log in.");

  const key = secret();
  let id;
  try {
    id = new ObjectId(jwt.verify(token, key).id);
  } catch {
    throw new HttpError(401, "Invalid or expired session.");
  }

  const db = await connectDB();
  const user = await db.collection("users").findOne({ _id: id });
  if (!user || !user.isActive) throw new HttpError(401, "Account unavailable.");
  return sessionUser(user);
}
