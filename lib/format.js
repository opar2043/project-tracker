export const PROJECT_STATUS = {
    planning: { label: "Planning", className: "bg-sky-50 text-sky-700" },
    active: { label: "Active", className: "bg-indigo-50 text-indigo-700" },
    on_hold: { label: "On hold", className: "bg-amber-50 text-amber-800" },
    completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700" },
};

export const TASK_STATUS = {
    todo: { label: "To do" },
    in_progress: { label: "In progress" },
    done: { label: "Done" },
};

export const PRIORITY = {
    low: { label: "Low", className: "bg-zinc-100 text-zinc-600" },
    medium: { label: "Medium", className: "bg-amber-50 text-amber-800" },
    high: { label: "High", className: "bg-red-50 text-red-700" },
};

// The user's local calendar day as YYYY-MM-DD, matching how due dates are stored.
export function today() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDate(value) {
    if (!value) return "";
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function percent(done, total) {
    return total ? Math.round((done / total) * 100) : 0;
}

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
    return error?.response?.data?.message || fallback;
}
