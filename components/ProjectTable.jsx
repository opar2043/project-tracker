"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AvatarStack } from "@/components/shared/Avatars";
import DataTable from "@/components/shared/DataTable";
import HealthDot from "@/components/shared/HealthDot";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const nowrap = "whitespace-nowrap";
const none = <span className="text-muted-foreground">—</span>;

const COLUMNS = [
    { key: "code", header: "Code", className: nowrap, cell: (p) => p.code || none },
    { key: "name", header: "Project", className: "min-w-52", cell: (p) => <Link href={`/projects/${p.id}`} className="font-medium break-words text-info-text hover:underline">{p.name}</Link> },
    { key: "client", header: "Client", cell: (p) => p.client || none },
    { key: "pm", header: "Manager", className: nowrap, cell: (p) => (p.members.find((m) => m.role === "pm") || p.owner)?.name || none },
    { key: "members", header: "Team", cell: (p) => <AvatarStack people={[p.owner, ...p.members].filter(Boolean)} max={3} /> },
    { key: "status", header: "Status", cell: (p) => <Badge tone={PROJECT_STATUS[p.status].tone}>{PROJECT_STATUS[p.status].label}</Badge> },
    { key: "health", header: "Health", className: nowrap, cell: (p) => <HealthDot health={p.health} label={p.delayed ? "Delayed" : undefined} /> },
    { key: "progress", header: "Progress", cell: (p) => <span className="flex min-w-32 items-center gap-2"><ProgressBar value={p.progress} label={`Progress of ${p.name}`} className="flex-1" /><span className="w-10 text-right text-xs tabular-nums">{p.progress}%</span></span> },
    { key: "openCount", header: "Open", className: "text-right tabular-nums" },
    { key: "overdueCount", header: "Overdue", className: "text-right tabular-nums", cell: (p) => <span className={p.overdueCount ? "font-medium text-danger-text" : undefined}>{p.overdueCount}</span> },
    { key: "dueDate", header: "Planned end", className: nowrap, cell: (p) => (p.dueDate ? <span className={cn(p.delayed && "font-medium text-danger-text")}>{formatDate(p.dueDate)}</span> : none) },
    { key: "updatedAt", header: "Last activity", className: cn(nowrap, "text-muted-foreground"), cell: (p) => formatDateTime(p.updatedAt) },
];

export default function ProjectTable({ projects }) {
    const router = useRouter();
    return <DataTable label="Projects" rows={projects} columns={COLUMNS} onRowClick={(p) => router.push(`/projects/${p.id}`)} />;
}
