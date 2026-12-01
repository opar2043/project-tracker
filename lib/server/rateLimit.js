import { createHash } from "node:crypto";
import { clientIp } from "./audit.js";
import { connectDB } from "./db.js";
import { LoginAttempt } from "./models.js";
import { HttpError } from "./validate.js";

const WINDOW_MS = 15 * 60 * 1000;

// Counted in MongoDB because serverless instances do not share memory.
async function hit(key, limit) {
  await connectDB();
  const window = Math.floor(Date.now() / WINDOW_MS);
  const id = createHash("sha256").update(`${window}:${key}`).digest("hex");
  const bump = () =>
    LoginAttempt.findOneAndUpdate(
      { _id: id },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date((window + 1) * WINDOW_MS) },
      },
      { upsert: true, returnDocument: "after" },
    );
  let doc;
  try {
    doc = await bump();
  } catch (error) {
    // Two first attempts raced to insert; the document exists now.
    if (error.code !== 11000) throw error;
    doc = await bump();
  }
  if (doc.count > limit)
    throw new HttpError(429, "Too many login attempts. Try again later.");
}

export const limitLogin = (request) => hit(`ip:${clientIp(request)}`, 20);
export const limitPasswordChange = (userId) => hit(`password:${userId}`, 10);
