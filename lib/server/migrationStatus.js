import mongoose from "mongoose";
import { isAdmin } from "./access.js";
import { Project } from "./models.js";

// True when an Admin still has data in the old format waiting for
// `npm run migrate`.
export async function migrationPending(user) {
  if (!isAdmin(user)) return false;
  // Tasks whose project is gone cannot be migrated, so they do not count.
  const [unmoved, oldProject] = await Promise.all([
    mongoose.connection.db.collection("tasks").aggregate([
      { $lookup: { from: "issues", localField: "_id", foreignField: "legacyTaskId", as: "issue" } },
      { $match: { issue: { $size: 0 } } },
      { $lookup: { from: "projects", localField: "projectId", foreignField: "_id", as: "project" } },
      { $match: { "project.0": { $exists: true } } },
      { $limit: 1 },
    ]).toArray(),
    Project.exists({ $or: [{ code: { $exists: false } }, { members: { $exists: false } }] }),
  ]);
  return unmoved.length > 0 || Boolean(oldProject);
}
