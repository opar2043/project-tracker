import { LOGIN_ENABLED } from "../config.js";
import { connectDB } from "./db.js";
import { json } from "./handle.js";
import { parseId, requestDate } from "./validate.js";
import { accessibleProjects } from "./access.js";
import { serializeProjects } from "./project.js";
import { serializeTasks } from "./task.js";

export async function getDashboard(req) {
  const date = requestDate(req);
  const projects = await accessibleProjects(req.user);
  const tasks = (await connectDB()).collection("tasks");
  const scope = { projectId: { $in: projects.map((p) => p._id) } };
  const open = { ...scope, status: { $ne: "done" } };

  const [openTasks, doneTasks, dueToday, overdue, myTasks] = await Promise.all([
    tasks.countDocuments(open),
    tasks.countDocuments({ ...scope, status: "done" }),
    tasks.countDocuments({ ...open, dueDate: date }),
    tasks.countDocuments({ ...open, dueDate: { $ne: null, $lt: date } }),
    tasks
      .aggregate([
        // With login off there is no "me", so list everyone's tasks.
        {
          $match: LOGIN_ENABLED
            ? { ...open, assigneeId: parseId(req.user.id) }
            : open,
        },
        // Undated tasks sort last.
        { $addFields: { sortDate: { $ifNull: ["$dueDate", "9999-12-31"] } } },
        { $sort: { sortDate: 1, createdAt: 1 } },
        { $limit: 6 },
      ])
      .toArray(),
  ]);

  const recent = [...projects]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 5);
  return json({
    stats: {
      projects: projects.length,
      activeProjects: projects.filter((p) => p.status === "active").length,
      openTasks,
      doneTasks,
      dueToday,
      overdue,
    },
    recentProjects: await serializeProjects(recent, req.user),
    myTasks: await serializeTasks(myTasks, projects),
  });
}
