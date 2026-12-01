import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { ADMIN_ROLE } from "../domain.js";
import { connectDB } from "./db.js";
import { User } from "./models.js";

// A password nobody knows, for accounts made while login is off.
export const unusablePassword = () =>
  bcrypt.hash(randomBytes(32).toString("base64"), 12);

// The account everyone acts as while login is off: the oldest active Admin,
// created on first use.
export async function getDefaultUser() {
  await connectDB();
  const existing = await User.findOne({ role: ADMIN_ROLE, isActive: true })
    .sort({ createdAt: 1 })
    .lean();
  if (existing) return existing;

  const email = (process.env.SUPERADMIN_EMAIL || "superadmin@example.com")
    .trim()
    .toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  const hash = password ? await bcrypt.hash(password, 12) : await unusablePassword();
  const create = () =>
    User.findOneAndUpdate(
      { email },
      {
        $set: { role: ADMIN_ROLE, isActive: true },
        $setOnInsert: { name: process.env.SUPERADMIN_NAME || "Super Admin", password: hash },
      },
      { upsert: true, returnDocument: "after", lean: true },
    );
  try {
    return await create();
  } catch (error) {
    // Two first requests raced to insert; the account exists now.
    if (error.code !== 11000) throw error;
    return create();
  }
}
