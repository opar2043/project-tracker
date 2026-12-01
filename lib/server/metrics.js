import { OPEN_STATUSES, addDays, dayKey } from "../domain.js";
import { Issue } from "./models.js";
import { businessToday } from "./validate.js";

const DAY_MS = 86400000;
const VELOCITY_DAYS = 28;

// Issue totals per project, in one query.
export async function issueMetrics(projectIds) {
  const today = businessToday();
  const open = { $in: ["$status", OPEN_STATUSES] };
  const overdue = { $and: [open, { $gt: ["$dueDate", null] }, { $lt: ["$dueDate", today] }] };
  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });
  const rows = await Issue.aggregate([
    { $match: { projectId: { $in: projectIds }, deletedAt: null } },
    {
      $group: {
        _id: "$projectId",
        total: { $sum: 1 },
        open: count(open),
        overdue: count(overdue),
        overdueCritical: count({ $and: [overdue, { $eq: ["$severity", "critical"] }] }),
        recentlyResolved: count({ $gte: ["$resolvedAt", new Date(Date.now() - VELOCITY_DAYS * DAY_MS)] }),
        avgResolutionMs: { $avg: { $cond: [{ $gt: ["$resolvedAt", null] }, { $subtract: ["$resolvedAt", "$loggedAt"] }, null] } },
        firstLoggedAt: { $min: "$loggedAt" },
      },
    },
  ]);
  return new Map(rows.map((row) => [row._id.toString(), row]));
}

const EMPTY = { total: 0, open: 0, overdue: 0, overdueCritical: 0, recentlyResolved: 0, avgResolutionMs: null };

// Progress, health, the Delayed flag and a finish forecast for one project.
export function projectHealth(project, metrics = EMPTY) {
  const today = businessToday();
  const done = metrics.total - metrics.open;
  const completed = project.status === "completed";
  const progress = completed ? 100 : metrics.total ? Math.round((done / metrics.total) * 100) : 0;
  const delayed = !completed && Boolean(project.dueDate) && project.dueDate < today;

  let behind = false;
  if (project.startDate && project.dueDate && project.dueDate > project.startDate) {
    const at = (day) => Date.parse(`${day}T00:00:00Z`);
    const elapsed = ((at(today) - at(project.startDate)) / (at(project.dueDate) - at(project.startDate))) * 100;
    behind = Math.min(100, elapsed) - progress > 20;
  }

  let health = "green";
  if (!completed) {
    if (delayed || metrics.overdueCritical) health = "red";
    else if (metrics.overdue || behind) health = "amber";
  }

  // At the pace of the last four weeks; unknown when nothing was resolved.
  let forecastEnd = null;
  if (!completed && metrics.open && metrics.recentlyResolved) {
    const perDay = metrics.recentlyResolved / VELOCITY_DAYS;
    forecastEnd = addDays(dayKey(), Math.min(3650, Math.ceil(metrics.open / perDay)));
  }

  return {
    issueCount: metrics.total,
    openCount: metrics.open,
    doneCount: done,
    overdueCount: metrics.overdue,
    progress,
    health,
    delayed,
    forecastEnd,
    resolutionRate: metrics.total ? Math.round((done / metrics.total) * 100) : null,
    avgResolutionHours: metrics.avgResolutionMs === null ? null : Math.round(metrics.avgResolutionMs / 3600000),
  };
}
