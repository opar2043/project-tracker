import mongoose from "mongoose";
import { PASSWORD_MIN, dayKey } from "../domain.js";

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function parseId(value, label = "id") {
  if (!/^[0-9a-f]{24}$/i.test(String(value ?? "")))
    throw new HttpError(400, `Invalid ${label}.`);
  return new mongoose.Types.ObjectId(String(value));
}

export function parseText(value, label, { max, required = false }) {
  if (value !== undefined && value !== null && typeof value !== "string")
    throw new HttpError(400, `${label} must be text.`);
  const text = (value ?? "").trim();
  if (required && !text) throw new HttpError(400, `${label} is required.`);
  if (text.length > max)
    throw new HttpError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}

export function parseEnum(value, label, allowed) {
  const values = Array.isArray(allowed) ? allowed : Object.keys(allowed);
  if (!values.includes(value)) throw new HttpError(400, `Invalid ${label}.`);
  return value;
}

// Dates are stored as plain YYYY-MM-DD strings so a due date means the same
// calendar day in every timezone.
export function parseDate(value, label = "due date") {
  if (value === null || value === undefined || value === "") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (match) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value))
      return String(value);
  }
  throw new HttpError(400, `Invalid ${label}.`);
}

export function parseEmail(value) {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (!email) throw new HttpError(400, "Email is required.");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new HttpError(400, "Enter a valid email address.");
  return email;
}

export function parsePassword(value) {
  const password = String(value ?? "");
  if (password.length < PASSWORD_MIN)
    throw new HttpError(400, `Password must be at least ${PASSWORD_MIN} characters.`);
  // bcrypt ignores everything past 72 bytes.
  if (Buffer.byteLength(password) > 72)
    throw new HttpError(400, "Password must be 72 bytes or fewer.");
  return password;
}

export function parseIds(value, label, max = 100) {
  if (!Array.isArray(value) || value.length > max)
    throw new HttpError(400, `${label} must be a list.`);
  return [...new Set(value.map(String))].map((id) => parseId(id, label));
}

export function parseTags(value) {
  if (!Array.isArray(value) || value.length > 20)
    throw new HttpError(400, "Tags must be a list of up to 20.");
  return [...new Set(value.map((tag) => parseText(tag, "Tag", { max: 30 }).toLowerCase()).filter(Boolean))];
}

// page and limit from the query string, kept within sane bounds.
export function parsePage(query, defaultLimit = 25) {
  const whole = (value, fallback) => (/^\d{1,6}$/.test(value ?? "") ? Number(value) : fallback);
  const page = Math.max(1, whole(query.page, 1));
  const limit = Math.min(100, Math.max(1, whole(query.limit, defaultLimit)));
  return { page, limit, skip: (page - 1) * limit };
}

// "Today" is always the business day, whatever the server's clock zone.
export const businessToday = () => dayKey();
