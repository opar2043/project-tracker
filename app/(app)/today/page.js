"use client";

import { useState } from "react";
import { LuCircleCheck } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import IssueRows from "@/components/IssueRows";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useFetch } from "@/lib/useFetch";

export default function TodayPage() {
    const { isAdmin } = useAuth();
    const [all, setAll] = useState(null);
    const showAll = all ?? isAdmin;
    const { data, error, loading, reload } = useFetch(`/issues?due=now&status=open&limit=100${showAll ? "" : "&scope=mine"}`);
    const overdue = data?.issues.filter((i) => i.overdue);
    const today = data?.issues.filter((i) => !i.overdue);
    const panel = "overflow-hidden rounded-xl border border-border bg-surface";
    return (
        <>
            <PageHeader title="Today" description="Open issues that are overdue or due today.">
                <div className="flex gap-2" role="group" aria-label="Whose issues">
                    <Button size="sm" variant={showAll ? "default" : "outline"} aria-pressed={showAll} onClick={() => setAll(true)}>Everyone</Button>
                    <Button size="sm" variant={showAll ? "outline" : "default"} aria-pressed={!showAll} onClick={() => setAll(false)}>Mine</Button>
                </div>
            </PageHeader>
            {loading && <ListSkeleton />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (
                <div className="space-y-8">
                    {overdue.length > 0 && <section><h2 className="mb-4 text-lg font-semibold text-danger-text">Overdue ({overdue.length})</h2><div className={panel}><IssueRows issues={overdue} /></div></section>}
                    <section>
                        <h2 className="mb-4 text-lg font-semibold text-foreground">Due today ({today.length})</h2>
                        {today.length ? <div className={panel}><IssueRows issues={today} /></div> : <EmptyState icon={LuCircleCheck} title="Nothing due today" />}
                    </section>
                    {data.total > data.issues.length && <p className="text-sm text-muted-foreground">Showing the latest {data.issues.length} of {data.total}.</p>}
                </div>
            )}
        </>
    );
}
