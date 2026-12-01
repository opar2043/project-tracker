import mongoose from "mongoose";
import { nextIssueId } from "../../lib/server/counters.js";
import { inTransaction } from "../../lib/server/db.js";
import { Issue, IssueHistory, Project } from "../../lib/server/models.js";

const STATUS = { todo: "open", in_progress: "in_progress", done: "resolved" };

// Copies tasks; the tasks collection itself is left untouched as a backup.
export async function up({ dryRun, log }) {
  const tasks = await mongoose.connection.db.collection("tasks").find().sort({ createdAt: 1, _id: 1 }).toArray();
  const moved = new Set((await Issue.find({ legacyTaskId: { $in: tasks.map((t) => t._id) } }, "legacyTaskId").lean()).map((i) => i.legacyTaskId.toString()));
  const pending = tasks.filter((t) => !moved.has(t._id.toString()));
  log(`${tasks.length} task(s), ${pending.length} to copy`);
  for (const task of pending) {
    const project = await Project.findById(task.projectId).lean();
    if (!project) {
      log(`SKIPPED "${task.title}": its project no longer exists`);
      continue;
    }
    if (dryRun) {
      log(`would copy "${task.title}" (${task.status} -> ${STATUS[task.status] || "open"})`);
      continue;
    }
    const loggedBy = task.createdBy || project.ownerId;
    const loggedAt = task.createdAt || new Date();
    const status = STATUS[task.status] || "open";
    const resolvedAt = status === "resolved" ? task.completedAt || task.updatedAt || loggedAt : null;
    const issueId = await nextIssueId(project);
    await inTransaction(async (session) => {
      const [issue] = await Issue.create([{
        issueId, projectId: project._id, title: task.title, description: task.description || "",
        category: "task", severity: task.priority || "medium", status,
        assignees: task.assigneeId ? [task.assigneeId] : [], dueDate: task.dueDate || null,
        loggedBy, loggedAt, resolvedAt, resolvedBy: null, legacyTaskId: task._id,
        createdAt: loggedAt, updatedAt: task.updatedAt || loggedAt,
      }], { session, timestamps: false });
      await IssueHistory.create([{ issueId: issue._id, field: "created", old: null, new: issueId, by: loggedBy, at: loggedAt }], { session });
    });
    log(`"${task.title}" -> ${issueId}`);
  }
}
