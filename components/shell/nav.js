import { LuBell, LuChartColumn, LuClock, LuFolder, LuLayoutDashboard, LuListChecks, LuScrollText, LuSettings, LuUsers } from "react-icons/lu";

// `adminOnly` hides a link; the server still enforces every permission.
export const NAV = [
    { href: "/dashboard", label: "Dashboard", icon: LuLayoutDashboard },
    {
        href: "/projects", label: "Projects", icon: LuFolder,
        children: [
            { href: "/projects", label: "All Projects" },
            { href: "/projects?view=created", label: "Created by Me" },
            { href: "/projects?view=assigned", label: "Assigned to Me" },
            { href: "/projects?view=archived", label: "Archived" },
        ],
    },
    { href: "/issues", label: "Issue Logs", icon: LuListChecks, badge: "myOpen" },
    { href: "/today", label: "Today", icon: LuClock, badge: "dueNow" },
    {
        href: "/reports", label: "Reports", icon: LuChartColumn,
        children: [
            { href: "/reports/project", label: "Project Report" },
            { href: "/reports/consolidated", label: "Consolidated Report", adminOnly: true },
            { href: "/reports/user-activity", label: "User Activity", adminOnly: true },
        ],
    },
    { href: "/notifications", label: "Notifications", icon: LuBell },
    { href: "/users", label: "Users", icon: LuUsers, adminOnly: true },
    { href: "/audit-log", label: "Audit Log", icon: LuScrollText, adminOnly: true },
    { href: "/settings", label: "Settings", icon: LuSettings },
];
