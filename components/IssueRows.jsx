import Link from "next/link";
import { LuBug, LuCircleHelp, LuListTodo, LuMessageSquare, LuRefreshCw, LuShieldAlert } from "react-icons/lu";
import { IconCircle } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { ISSUE_CATEGORIES, ISSUE_STATUS, SEVERITY, isOpenStatus } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";

const ICONS = { bug: LuBug, task: LuListTodo, change_request: LuRefreshCw, risk: LuShieldAlert, question: LuCircleHelp, other: LuMessageSquare };

// Each row opens the issue inside its project until the issue page exists (Step 6).
export default function IssueRows({ issues }) {
    return (
        <ul className="divide-y divide-border">
            {issues.map((issue) => {
                const badge = isOpenStatus(issue.status) ? SEVERITY[issue.severity] : ISSUE_STATUS[issue.status];
                return (
                    <li key={issue.id}>
                        <Link href={`/projects/${issue.project.id}?issue=${issue.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-offset-[-2px]">
                            <IconCircle icon={ICONS[issue.category] || LuMessageSquare} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-foreground">{issue.title}</span>
                                <span className="block truncate text-xs text-muted-foreground">{issue.issueId} · {ISSUE_CATEGORIES[issue.category]}{issue.overdue && <span className="font-medium text-danger-text"> · Overdue {formatDate(issue.dueDate)}</span>}</span>
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground max-md:hidden">{formatDateTime(issue.loggedAt)}</span>
                            <span className="flex w-32 shrink-0 flex-col items-end gap-1 max-sm:w-auto">
                                <Badge tone={badge.tone}>{badge.label}</Badge>
                                <span className="max-w-full truncate text-xs text-muted-foreground max-sm:hidden">by {issue.loggedBy?.name || "Unknown"}</span>
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
