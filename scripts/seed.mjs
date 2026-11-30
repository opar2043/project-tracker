import nextEnv from "@next/env";
import bcrypt from "bcryptjs";
import { closeDB, connectDB } from "../lib/server/db.js";

// Reads .env.local exactly as the app does; "true" selects development files.
nextEnv.loadEnvConfig(process.cwd(), true);

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
const db = await connectDB();
const users = db.collection("users");
const email = String(process.env.SUPERADMIN_EMAIL || "")
  .trim()
  .toLowerCase();

if (!email) throw new Error("SUPERADMIN_EMAIL is required.");
const existing = await users.findOne({ email });
if (existing) {
  console.log("Super-admin already exists.");
} else {
  const name = process.env.SUPERADMIN_NAME || "Super Admin";
  const password = process.env.SUPERADMIN_PASSWORD || "change_me";
  if (password.length < 6)
    throw new Error("SUPERADMIN_PASSWORD must be at least 6 characters.");
  const now = new Date();
  await users.insertOne({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    role: "superadmin",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log(`Created super-admin ${email}`);
}
await closeDB();
