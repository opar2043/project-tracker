import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";

// A password nobody knows, for accounts made while login is off.
export const unusablePassword = () =>
  bcrypt.hash(randomBytes(32).toString("base64"), 12);

// The account everyone acts as while login is off: the oldest active
// superadmin, created on first use.
export async function getDefaultUser() {
  const users = (await connectDB()).collection("users");
  const existing = await users.findOne(
    { role: "superadmin", isActive: true },
    { sort: { createdAt: 1 } },
  );
  if (existing) return existing;

  const email = (process.env.SUPERADMIN_EMAIL || "superadmin@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  const now = new Date();
  const create = [
    { email },
    {
      $set: { role: "superadmin", isActive: true, updatedAt: now },
      $setOnInsert: {
        name: process.env.SUPERADMIN_NAME || "Super Admin",
        password: password
          ? await bcrypt.hash(password, 12)
          : await unusablePassword(),
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" },
  ];
  try {
    return await users.findOneAndUpdate(...create);
  } catch (error) {
    // Two first requests raced to insert; the account exists now.
    if (error.code !== 11000) throw error;
    return users.findOneAndUpdate(...create);
  }
}
