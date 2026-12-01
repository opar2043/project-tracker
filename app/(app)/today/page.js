"use client";

import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import TaskList from "@/components/TaskList";
import { Button } from "@/components/ui/button";
import { LOGIN_ENABLED } from "@/lib/config";
import { useFetch } from "@/lib/useFetch";

export default function TodayPage() {
    const [mine, setMine] = useState(false);
    const { data, error, loading, reload } = useFetch(`/tasks/today?mine=${mine}`, { withDate: true });
    return (
        <>
            <PageHeader title="Today" description="Tasks that are overdue or due today." />
            {LOGIN_ENABLED && <div className="mb-4 flex gap-2" role="group" aria-label="Filter tasks">
                <Button size="sm" variant={mine ? "outline" : "default"} aria-pressed={!mine} onClick={() => setMine(false)}>All tasks</Button>
                <Button size="sm" variant={mine ? "default" : "outline"} aria-pressed={mine} onClick={() => setMine(true)}>Assigned to me</Button>
            </div>}
            {loading && <ListSkeleton />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (
                <div className="space-y-8">
                    {data.overdue.length > 0 && (
                        <section>
                            <h2 className="mb-3 text-sm font-semibold text-danger-text">Overdue ({data.overdue.length})</h2>
                            <TaskList tasks={data.overdue} onChanged={reload} />
                        </section>
                    )}
                    <section>
                        <h2 className="mb-3 text-sm font-semibold text-foreground">Due today ({data.today.length})</h2>
                        {data.today.length ? <TaskList tasks={data.today} onChanged={reload} /> : <EmptyState title="Nothing due today" />}
                    </section>
                </div>
            )}
        </>
    );
}
