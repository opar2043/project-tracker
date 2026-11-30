import { createHash } from "node:crypto";
import { connectDB } from "./db.js";
import { HttpError } from "./validate.js";

const WINDOW_MS = 15 * 60 * 1000;

// Counted in MongoDB because serverless instances do not share memory.
async function hit(key, limit) {
  const db = await connectDB();
  const window = Math.floor(Date.now() / WINDOW_MS);
  const id = createHash("sha256").update(`${window}:${key}`).digest("hex");
  const attempts = db.collection("loginAttempts");
  const update = [
    { _id: id },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((window + 1) * WINDOW_MS) },
    },
    { upsert: true, returnDocument: "after" },
  ];
  let doc;
  try {
    doc = await attempts.findOneAndUpdate(...update);
  } catch (error) {
    // Two first attempts raced to insert; the document exists now.
    if (error.code !== 11000) throw error;
    doc = await attempts.findOneAndUpdate(...update);
  }
  if (doc.count > limit)
    throw new HttpError(429, "Too many login attempts. Try again later.");
}

// The nearest proxy appends the last address, so earlier ones can be forged.
export async function limitLogin(request, email) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  await hit(`ip:${forwarded.split(",").pop().trim() || "unknown"}`, 10);
  await hit(`email:${email}`, 30);
}
