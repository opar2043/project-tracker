import { Counter, Project } from "./models.js";

// Atomic, so two simultaneous requests never get the same number.
export async function nextNumber(id) {
  for (let attempt = 0; ; attempt++) {
    try {
      const doc = await Counter.findOneAndUpdate(
        { _id: id },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: "after" },
      );
      return doc.seq;
    } catch (error) {
      // Two first uses raced to insert the counter; it exists now.
      if (error.code !== 11000 || attempt > 2) throw error;
    }
  }
}

const pad = (n) => String(n).padStart(4, "0");

export const nextProjectCode = async () => `PRJ-${pad(await nextNumber("project"))}`;

// Projects from before the upgrade get a code the first time they need one.
export async function ensureProjectCode(project) {
  if (project.code) return project.code;
  const updated = await Project.findOneAndUpdate(
    { _id: project._id, code: { $exists: false } },
    { $set: { code: await nextProjectCode() } },
    { returnDocument: "after", timestamps: false },
  );
  return (updated || (await Project.findById(project._id))).code;
}

export async function nextIssueId(project) {
  const code = await ensureProjectCode(project);
  return `${code}-ISS-${pad(await nextNumber(`issue:${project._id}`))}`;
}
