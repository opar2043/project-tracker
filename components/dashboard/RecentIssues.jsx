"use client";

import Link from "next/link";
import { useState } from "react";
import { LuInbox, LuList, LuSearch } from "react-icons/lu";
import IssueTable from "@/components/IssueTable";
import { IconCircle } from "@/components/shared/states";
import { Select } from "@/components/ui/select";
import { addDays } from "@/lib/domain";

const RANGES = { today: ["Today", 0], week: ["This Week", -6], month: ["This Month", -29] };
const iconLink = "flex size-9 items-center justify-center rounded-lg border border-input text-foreground transition-colors duration-150 hover:bg-accent";

export default function RecentIssues({ recent, today }) {
    const [range, setRange] = useState("today");
    const { issues, total } = recent[range];
    const [label, offset] = RANGES[range];
    const all = `/issues?from=${addDays(today, offset)}`;
    return (
        <section aria-labelledby="recent-title" className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center gap-2 p-5 pb-3">
                <h2 id="recent-title" className="mr-auto text-base font-medium text-foreground">Recent Issue Logs</h2>
                <Link href={all} className={iconLink} aria-label={`List all issues: ${label}`}><LuList className="size-4" aria-hidden /></Link>
                <Link href="/issues" className={iconLink} aria-label="Find issues"><LuSearch className="size-4" aria-hidden /></Link>
            </div>
            <div className="flex items-center justify-between px-5 pb-2">
                <p className="text-sm text-muted-foreground">{label}{total > 0 && ` (${total})`}</p>
                <Select aria-label="Time range" className="w-36" value={range} onChange={(e) => setRange(e.target.value)}>{Object.entries(RANGES).map(([key, [name]]) => <option key={key} value={key}>{name}</option>)}</Select>
            </div>
            {issues.length
                ? <IssueTable bare label="Recent issue logs" issues={issues} show={["issueId", "title", "severity", "status", "loggedBy", "loggedAt"]} />
                : <div className="flex flex-col items-center gap-3 px-5 py-8 text-center text-sm text-muted-foreground"><IconCircle icon={LuInbox} />No issues logged {label.toLowerCase()}.</div>}
            {total > issues.length && <Link href={all} className="block border-t border-border p-3 text-center text-sm font-medium text-info-text hover:underline">View all {total}</Link>}
        </section>
    );
}
