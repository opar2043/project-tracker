import { OPEN_STATUSES, TIME_ZONE, addDays, isOpenStatus } from "../domain.js";
import { isAdmin, projectFilter, projectPeople, userMap } from "./access.js";
import { json } from "./handle.js";
import { serializeIssues, startOfDay } from "./issue.js";
import { Issue, Project, User } from "./models.js";
import { serializeProjects } from "./project.js";
import { HttpError, businessToday, parseDate, parseId, parseText } from "./validate.js";

const SPARK_DAYS = 14;
const days = (count, today) => Array.from({ length: count }, (_, i) => addDays(today, i - count + 1));
const month = (day) => day.slice(0, 7);

function months(count, today) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - count + i, 1)).toISOString().slice(0, 7));
}

// Values at the end of each of the last 14 days; the last one is right now.
// An issue reopened after being resolved counts as open throughout.
async function sparklines(scope, today, metrics) {
  const range = days(SPARK_DAYS, today);
  const issues = await Issue.find(
    { ...scope, $or: [{ status: { $in: OPEN_STATUSES } }, { resolvedAt: { $gte: startOfDay(range[0]) } }] },
    "loggedBy assignees severity dueDate status loggedAt resolvedAt",
  ).lean();
  const series = range.map((day) => {
    const end = startOfDay(addDays(day, 1));
    const open = issues.filter((i) => i.loggedAt < end && (isOpenStatus(i.status) || i.resolvedAt >= end));
    return metrics.map((matches) => open.filter((i) => matches(i, day)).length);
  });
  return metrics.map((_, k) => series.map((row) => row[k]));
}

// Logged and resolved per day for a year, then rolled up to each period.
async function activity(scope, today) {
  const start = startOfDay(`${months(12, today)[0]}-01`);
  const perDay = (field) => [
    { $match: { ...scope, [field]: { $gte: start } } },
    {
      $group: {
        _id: { $dateToString: { date: `$${field}`, format: "%Y-%m-%d", timezone: TIME_ZONE } },
        count: { $sum: 1 },
        done: { $sum: { $cond: [{ $in: ["$status", OPEN_STATUSES] }, 0, 1] } },
      },
    },
  ];
  const [logged, resolved] = await Promise.all([Issue.aggregate(perDay("loggedAt")), Issue.aggregate(perDay("resolvedAt"))]);

  const roll = (buckets, key) => {
    const points = new Map(buckets.map((b) => [b, { key: b, logged: 0, resolved: 0 }]));
    let total = 0;
    let done = 0;
    for (const row of logged) {
      const point = points.get(key(row._id));
      if (!point) continue;
      point.logged += row.count;
      total += row.count;
      done += row.done;
    }
    for (const row of resolved) {
      const point = points.get(key(row._id));
      if (point) point.resolved += row.count;
    }
    const list = [...points.values()];
    return {
      points: list,
      average: Math.round((total / list.length) * 10) / 10,
      // Of the issues logged in this period, the share no longer open.
      resolutionRate: total ? Math.round((done / total) * 100) : null,
    };
  };
  const same = (day) => day;
  return {
    weekly: roll(days(7, today), same),
    monthly: roll(days(30, today), same),
    yearly: roll(months(12, today), month),
  };
}

async function recent(scope, projects, today) {
  const since = { today, week: addDays(today, -6), month: addDays(today, -29) };
  const lists = await Promise.all(Object.entries(since).map(async ([key, day]) => {
    const filter = { ...scope, loggedAt: { $gte: startOfDay(day) } };
    const [issues, total] = await Promise.all([Issue.find(filter).sort({ loggedAt: -1 }).limit(6).lean(), Issue.countDocuments(filter)]);
    return [key, { issues: await serializeIssues(issues, projects), total }];
  }));
  return Object.fromEntries(lists);
}

// Stats for the chosen date range; everything when no range is given.
async function strip(scope, projects, query, wholeSystem) {
  const range = {};
  if (query.from) range.$gte = startOfDay(parseDate(query.from, "from date"));
  if (query.to) range.$lt = startOfDay(addDays(parseDate(query.to, "to date"), 1));
  const within = (field) => (Object.keys(range).length ? { [field]: range } : {});
  const [logged, resolved, members] = await Promise.all([
    Issue.countDocuments({ ...scope, ...within("loggedAt") }),
    Issue.countDocuments({ ...scope, status: { $nin: OPEN_STATUSES }, ...within("resolvedAt") }),
    wholeSystem
      ? User.countDocuments({ isActive: true })
      : User.countDocuments({ _id: { $in: projects.flatMap(projectPeople) }, isActive: true }),
  ]);
  return { projects: projects.length, logged, resolved, members };
}

async function build(user, query, admin) {
  const today = businessToday();
  const and = [admin ? {} : projectFilter({ ...user, role: "member" }), { archivedAt: null }];
  if (query.projectId) and.push({ _id: parseId(query.projectId, "project id") });
  if (query.department) and.push({ department: parseText(query.department, "Department", { max: 80 }) });
  const projects = await Project.find({ $and: and }).sort({ updatedAt: -1 }).lean();
  const scope = { projectId: { $in: projects.map((p) => p._id) }, deletedAt: null };

  const isMine = (i) => i.loggedBy.toString() === user.id;
  const isAssigned = (i) => i.assignees.some((a) => a.toString() === user.id);
  const isOverdue = (i, day) => Boolean(i.dueDate) && i.dueDate < day;
  const metrics = admin
    ? [() => true, (i) => i.severity === "critical"]
    : [isMine, isAssigned, (i, day) => isOverdue(i, day) && (isMine(i) || isAssigned(i))];

  const ranked = [...projects].sort((a, b) => (b.status === "active") - (a.status === "active") || b.updatedAt - a.updatedAt);
  const loggable = ranked.slice(0, 200);
  const [series, chart, recentLogs, stats, featured, people] = await Promise.all([
    sparklines(scope, today, metrics),
    activity(scope, today),
    recent(scope, projects, today),
    strip(scope, projects, query, admin && !query.projectId && !query.department),
    serializeProjects(ranked.slice(0, 8), user),
    userMap(loggable.flatMap(projectPeople)),
  ]);

  const active = projects.filter((p) => p.status === "active");
  const kpi = (label, values, href) => ({ label, value: values.at(-1), series: values, href });
  const kpis = admin
    ? [
        // By creation date: status changes before this upgrade were not recorded.
        kpi("Active Projects", days(SPARK_DAYS, today).map((day) => active.filter((p) => p.createdAt < startOfDay(addDays(day, 1))).length), "/projects?status=active"),
        kpi("Open Issues", series[0], "/issues?status=open"),
        kpi("Critical Issues", series[1], "/issues?status=open&severity=critical"),
      ]
    : [
        kpi("My Open Issues", series[0], "/issues?status=open&scope=logged"),
        kpi("Assigned to Me", series[1], "/issues?status=open&scope=assigned"),
        kpi("Overdue", series[2], "/issues?due=overdue&scope=mine"),
      ];

  return {
    view: admin ? "admin" : "me",
    today,
    kpis,
    chart,
    recent: recentLogs,
    stats,
    featured,
    loggable: loggable.map((p) => ({
      id: p._id.toString(), code: p.code || null, name: p.name,
      people: projectPeople(p).map((id) => people.get(id.toString())).filter(Boolean),
    })),
    departments: [...new Set(projects.map((p) => p.department).filter(Boolean))].sort(),
  };
}

export const myDashboard = async ({ user, query }) => json(await build(user, query, false));

export async function adminDashboard({ user, query }) {
  if (!isAdmin(user)) throw new HttpError(403, "Forbidden.");
  return json(await build(user, query, true));
}
