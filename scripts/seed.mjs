import nextEnv from "@next/env";
import bcrypt from "bcryptjs";
import { ADMIN_ROLE } from "../lib/domain.js";

// Reads .env.local exactly as the app does; "true" selects development files.
nextEnv.loadEnvConfig(process.cwd(), true);
const { closeDB, connectDB } = await import("../lib/server/db.js");
const { User } = await import("../lib/server/models.js");

const email = String(process.env.SUPERADMIN_EMAIL || "").trim().toLowerCase();
if (!email) throw new Error("SUPERADMIN_EMAIL is required.");
const password = process.env.SUPERADMIN_PASSWORD || "";
if (password.length < 8) throw new Error("SUPERADMIN_PASSWORD must be at least 8 characters.");

await connectDB();
try {
  if (await User.exists({ email })) {
    console.log("The Admin account already exists.");
  } else {
    await User.create({
      name: process.env.SUPERADMIN_NAME || "Super Admin",
      email,
      password: await bcrypt.hash(password, 12),
      role: ADMIN_ROLE,
      isActive: true,
    });
    console.log(`Created Admin ${email}`);
  }
} finally {
  await closeDB();
}
