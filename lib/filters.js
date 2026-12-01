import { ISSUE_CATEGORIES, ISSUE_STATUS, PROJECT_STATUS, SEVERITY } from "@/lib/domain";
import { formatDate } from "@/lib/format";

const labels = (map) => Object.entries(map).map(([key, item]) => [key, item.label || item]);
const date = (key, label) => ({ key, label, type: "date" });

// Which URL filters each page understands.
export const FILTERS = {
    "/dashboard": [
        { key: "projectId", label: "Project", all: "All projects", source: "projects" },
        { key: "department", label: "Department", all: "All departments", source: "departments" },
        date("from", "From"), date("to", "To"),
    ],
    "/projects": [
        { key: "status", label: "Status", all: "All statuses", options: labels(PROJECT_STATUS) },
        { key: "department", label: "Department", all: "All departments", source: "departments" },
        date("from", "End from"), date("to", "End to"),
    ],
    "/issues": [
        { key: "projectId", label: "Project", all: "All projects", source: "projects" },
        { key: "status", label: "Status", all: "All statuses", options: [["open", "Open (all)"], ...labels(ISSUE_STATUS).filter(([key]) => key !== "open")] },
        { key: "severity", label: "Severity", all: "All severities", options: labels(SEVERITY) },
        { key: "category", label: "Category", all: "All categories", options: labels(ISSUE_CATEGORIES) },
        { key: "scope", label: "People", all: "Everyone", options: [["logged", "Logged by me"], ["assigned", "Assigned to me"], ["mine", "Logged by or assigned to me"]] },
        { key: "due", label: "Due", all: "Any time", options: [["overdue", "Overdue"], ["today", "Due today"], ["now", "Overdue or due today"]] },
        date("from", "Logged from"), date("to", "Logged to"),
    ],
};

export function filterOptions(field, projects) {
    if (field.source === "projects") return projects.map((p) => [p.id, p.code ? `${p.code} · ${p.name}` : p.name]);
    if (field.source === "departments") return [...new Set(projects.map((p) => p.department).filter(Boolean))].sort().map((d) => [d, d]);
    return field.options;
}

// [key, text] for every filter set in the URL.
export function activeFilters(pathname, params, projects = []) {
    return (FILTERS[pathname] || []).filter((f) => params.get(f.key)).map((f) => {
        const value = params.get(f.key);
        const text = f.type === "date" ? formatDate(value) : filterOptions(f, projects).find(([key]) => key === value)?.[1] || (f.source ? "selected" : value);
        return [f.key, `${f.label}: ${text}`];
    });
}
