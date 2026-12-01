// npm run migrate -- --dry-run   shows what would change, writes nothing
// npm run migrate                backs up, then applies every pending migration
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import nextEnv from "@next/env";
import mongoose from "mongoose";

nextEnv.loadEnvConfig(process.cwd(), true);
const dryRun = process.argv.includes("--dry-run");
// Stops models from creating indexes during a dry run.
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);

const { closeDB, connectDB } = await import("../lib/server/db.js");
const models = await import("../lib/server/models.js");
await connectDB();
const db = mongoose.connection.db;
console.log(`Database: ${db.databaseName}${dryRun ? " (dry run)" : ""}`);

try {
  if (!dryRun) {
    const backup = { at: new Date(), database: db.databaseName };
    for (const name of ["projects", "tasks"]) backup[name] = await db.collection(name).find().toArray();
    backup.userRoles = await db.collection("users").find({}, { projection: { role: 1 } }).toArray();
    mkdirSync("backups", { recursive: true });
    const file = `backups/before-migrate-${backup.at.toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, mongoose.mongo.BSON.EJSON.stringify(backup, null, 1), { mode: 0o600 });
    console.log(`Backup of projects, tasks and user roles: ${file}`);
    // The unique indexes are what make a second run safe.
    for (const model of [models.Project, models.Issue, models.Counter]) await model.createIndexes();
  }
  const done = new Set((await db.collection("migrations").find().toArray()).map((m) => m._id));
  for (const file of readdirSync(new URL("./migrations/", import.meta.url)).filter((f) => f.endsWith(".mjs")).sort()) {
    const { up } = await import(`./migrations/${file}`);
    console.log(`\n${file}${done.has(file) ? " (ran before; checking for anything new)" : ""}`);
    await up({ dryRun, log: (text) => console.log(`  ${text}`) });
    if (!dryRun) await db.collection("migrations").updateOne({ _id: file }, { $set: { lastRunAt: new Date() } }, { upsert: true });
  }
  console.log(dryRun ? "\nNothing was written." : "\nDone.");
} finally {
  await closeDB();
}
