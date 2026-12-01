export const PROJECT_STATUS = {
    planning: { label: "Planning", tone: "neutral" },
    active: { label: "Active", tone: "info" },
    on_hold: { label: "On hold", tone: "warning" },
    completed: { label: "Completed", tone: "success" },
};

export const TASK_STATUS = {
    todo: { label: "To do" },
    in_progress: { label: "In progress" },
    done: { label: "Done" },
};

export const PRIORITY = {
    low: { label: "Low", tone: "neutral" },
    medium: { label: "Medium", tone: "warning" },
    high: { label: "High", tone: "danger" },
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
    return new Date(year, month - 1, day).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function percent(done, total) {
    return total ? Math.round((done / total) * 100) : 0;
}

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
    return error?.response?.data?.message || fallback;
}
