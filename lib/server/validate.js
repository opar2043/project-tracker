import { ObjectId } from "mongodb";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const PROJECT_STATUSES = ["planning", "active", "on_hold", "completed"];
export const TASK_STATUSES = ["todo", "in_progress", "done"];
export const PRIORITIES = ["low", "medium", "high"];

export function parseId(value, label = "id") {
  if (!/^[0-9a-f]{24}$/i.test(String(value ?? "")))
    throw new HttpError(400, `Invalid ${label}.`);
  return new ObjectId(String(value));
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
  if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${label}.`);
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
  if (password.length < 6)
    throw new HttpError(400, "Password must be at least 6 characters.");
  // bcrypt ignores everything past 72 bytes.
  if (Buffer.byteLength(password) > 72)
    throw new HttpError(400, "Password must be 72 bytes or fewer.");
  return password;
}

// The browser sends its local date; fall back to the server's UTC date.
export function requestDate(req) {
  return (
    parseDate(req.query.date, "date") || new Date().toISOString().slice(0, 10)
  );
}
