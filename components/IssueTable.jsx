"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AvatarStack } from "@/components/shared/Avatars";
import DataTable from "@/components/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { ISSUE_CATEGORIES, ISSUE_STATUS, SEVERITY } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";

const nowrap = "whitespace-nowrap";
const none = <span className="text-muted-foreground">—</span>;
const titleClass = "text-left font-medium break-words text-info-text hover:underline";

const COLUMNS = {
    issueId: { header: "ID", className: `${nowrap} text-muted-foreground` },
    title: { header: "Title", className: "min-w-52", cell: (i) => <Link href={issueHref(i)} className={titleClass}>{i.title}</Link> },
    project: { header: "Project", className: "min-w-36", cell: (i) => i.project.name },
    category: { header: "Category", className: nowrap, cell: (i) => ISSUE_CATEGORIES[i.category] },
    severity: { header: "Severity", cell: (i) => <Badge tone={SEVERITY[i.severity].tone}>{SEVERITY[i.severity].label}</Badge> },
    status: { header: "Status", cell: (i) => <Badge tone={ISSUE_STATUS[i.status].tone}>{ISSUE_STATUS[i.status].label}</Badge> },
    assignees: { header: "Assignees", cell: (i) => (i.assignees.length ? <AvatarStack people={i.assignees} max={3} /> : none) },
    loggedBy: { header: "Logged by", className: nowrap, cell: (i) => i.loggedBy?.name || "Unknown" },
    loggedAt: { header: "Logged at", className: nowrap, cell: (i) => formatDateTime(i.loggedAt) },
    dueDate: { header: "Due", className: nowrap, cell: (i) => (i.dueDate ? <span className={i.overdue ? "font-medium text-danger-text" : undefined}>{formatDate(i.dueDate)}{i.overdue && " (overdue)"}</span> : none) },
};
const issueHref = (i) => `/projects/${i.project.id}?issue=${i.id}`;
const ALL = Object.keys(COLUMNS);

// Pass `onOpen` to open issues in place, and `onStatus` to edit status in the row.
export default function IssueTable({ issues, show = ALL, label = "Issues", bare, onOpen, onStatus, busyId }) {
    const router = useRouter();
    const columns = show.map((key) => {
        const column = { key, ...COLUMNS[key] };
        if (key === "title" && onOpen) column.cell = (i) => <button type="button" className={titleClass} onClick={() => onOpen(i)}>{i.title}</button>;
        if (key === "status" && onStatus)
            column.cell = (i) => (
                <Select aria-label={`Status of "${i.title}"`} className="h-8 w-36 md:text-xs" value={i.status} disabled={busyId === i.id} onChange={(e) => onStatus(i, e.target.value)}>
                    {[i.status, ...ISSUE_STATUS[i.status].next].map((s) => <option key={s} value={s}>{ISSUE_STATUS[s].label}</option>)}
                </Select>
            );
        return column;
    });
    return <DataTable label={label} rows={issues} columns={columns} bare={bare} onRowClick={onOpen || ((i) => router.push(issueHref(i)))} />;
}
