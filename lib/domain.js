// Business vocabulary shared by the API and the UI. SPEC.md was not available
// when this was written; values marked (SPEC) should be checked against it.

export const TIME_ZONE = "Asia/Dhaka";

// Stored values. "superadmin" is the Admin role. Accounts from before the
// upgrade may hold "admin", which always meant an ordinary user: never treat it
// as Admin.
export const ADMIN_ROLE = "superadmin";
export const MEMBER_ROLE = "member";
export const USER_ROLES = { superadmin: "Admin", member: "Member" };
export const normalizeRole = (role) => (role === ADMIN_ROLE ? ADMIN_ROLE : MEMBER_ROLE);

export const PROJECT_ROLES = { pm: "Project Manager", member: "Member" }; // (SPEC)

export const PROJECT_STATUS = {
    planning: { label: "Planning", tone: "neutral" },
    active: { label: "Active", tone: "info" },
    on_hold: { label: "On hold", tone: "warning" },
    completed: { label: "Completed", tone: "success" },
};

export const ISSUE_CATEGORIES = { // (SPEC)
    bug: "Bug",
    task: "Task",
    change_request: "Change Request",
    risk: "Risk",
    question: "Question",
    other: "Other",
};

export const SEVERITY = { // (SPEC)
    low: { label: "Low", tone: "neutral" },
    medium: { label: "Medium", tone: "info" },
    high: { label: "High", tone: "warning" },
    critical: { label: "Critical", tone: "danger" },
};

export const ISSUE_STATUS = { // (SPEC)
    open: { label: "Open", tone: "info", next: ["in_progress", "resolved"] },
    in_progress: { label: "In Progress", tone: "warning", next: ["open", "resolved"] },
    resolved: { label: "Resolved", tone: "success", next: ["closed", "reopened"] },
    closed: { label: "Closed", tone: "neutral", next: ["reopened"] },
    reopened: { label: "Reopened", tone: "danger", next: ["in_progress", "resolved"] },
};
export const OPEN_STATUSES = ["open", "in_progress", "reopened"];
export const isOpenStatus = (status) => OPEN_STATUSES.includes(status);

export const PASSWORD_MIN = 8; // (SPEC)
export const LOCKOUT = { attempts: 5, minutes: 15 }; // (SPEC)

// Extension -> served type and accepted file signatures (hex prefixes).
const ZIP = ["504b0304", "504b0506"];
const OLE = ["d0cf11e0a1b11ae1"];
export const FILE_TYPES = { // (SPEC)
    pdf: { mime: "application/pdf", magic: ["25504446"], preview: true },
    png: { mime: "image/png", magic: ["89504e470d0a1a0a"], preview: true },
    jpg: { mime: "image/jpeg", magic: ["ffd8ff"], preview: true },
    jpeg: { mime: "image/jpeg", magic: ["ffd8ff"], preview: true },
    gif: { mime: "image/gif", magic: ["474946383761", "474946383961"], preview: true },
    webp: { mime: "image/webp", magic: ["52494646"], preview: true },
    docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", magic: ZIP },
    xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", magic: ZIP },
    pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", magic: ZIP },
    zip: { mime: "application/zip", magic: ZIP },
    doc: { mime: "application/msword", magic: OLE },
    xls: { mime: "application/vnd.ms-excel", magic: OLE },
    txt: { mime: "text/plain; charset=utf-8", text: true },
    csv: { mime: "text/csv; charset=utf-8", text: true },
};

// Calendar day (YYYY-MM-DD) in the business time zone.
export function dayKey(date = new Date()) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

// "2026-12-01" + n days, on plain calendar days.
export function addDays(day, n) {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + n);
    return date.toISOString().slice(0, 10);
}
