"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LuSearchX } from "react-icons/lu";
import IssueRows from "@/components/IssueRows";
import FilterChips from "@/components/shared/FilterChips";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { useFetch } from "@/lib/useFetch";

// A working list for drill-downs. Step 6 replaces it with the full table.
export default function IssuesPage() {
    const params = useSearchParams();
    const { data, error, loading, reload } = useFetch(params.size ? `/issues?${params}` : "/issues");
    const pages = data ? Math.ceil(data.total / data.limit) : 0;
    const pageHref = (page) => {
        const next = new URLSearchParams(params);
        next.set("page", page);
        return `/issues?${next}`;
    };
    const link = "rounded-lg border border-input bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent";

    return (
        <>
            <PageHeader title="Issue Logs" description={data ? `${data.total} ${data.total === 1 ? "issue" : "issues"}` : undefined} />
            <FilterChips />
            {loading && <ListSkeleton />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (data.issues.length
                ? <div className="overflow-hidden rounded-xl border border-border bg-surface"><IssueRows issues={data.issues} /></div>
                : <EmptyState icon={LuSearchX} title="No issues found">Try a different filter, or log an issue from the dashboard.</EmptyState>)}
            {pages > 1 && (
                <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
                    {data.page > 1 ? <Link className={link} href={pageHref(data.page - 1)}>Previous</Link> : <span />}
                    <span>Page {data.page} of {pages}</span>
                    {data.page < pages ? <Link className={link} href={pageHref(data.page + 1)}>Next</Link> : <span />}
                </nav>
            )}
        </>
    );
}
