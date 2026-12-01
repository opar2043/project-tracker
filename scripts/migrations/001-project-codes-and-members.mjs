import { ensureProjectCode } from "../../lib/server/counters.js";
import { Project } from "../../lib/server/models.js";

// Codes in creation order; plain member ids become members with a role.
export async function up({ dryRun, log }) {
  const uncoded = await Project.find({ code: { $exists: false } }).sort({ createdAt: 1, _id: 1 }).lean();
  log(`${uncoded.length} project(s) need a code`);
  if (!dryRun) for (const project of uncoded) log(`${project.name} -> ${await ensureProjectCode(project)}`);

  const old = await Project.find({ members: { $exists: false } }).lean();
  log(`${old.length} project(s) have members in the old format`);
  if (dryRun) return;
  for (const project of old)
    await Project.updateOne(
      { _id: project._id, members: { $exists: false } },
      {
        $set: { members: (project.memberIds || []).map((userId) => ({ userId, role: "member", addedAt: project.createdAt })) },
        $unset: { memberIds: 1 },
      },
      { timestamps: false },
    );
}
