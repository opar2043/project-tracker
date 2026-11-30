"use client";

import Link from "next/link";
import AppShell from "@/components/AppShell";
import ProjectCard from "@/components/ProjectCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import TaskList from "@/components/TaskList";
import { LOGIN_ENABLED } from "@/lib/config";
import { useFetch } from "@/lib/useFetch";

function Stat({ label, value, note, alert }) {
    return (
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-sm text-zinc-500">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${alert ? "text-red-700" : "text-zinc-950"}`}>{value}</p>
            <p className="mt-1 text-xs text-zinc-500">{note}</p>
        </div>
    );
}

export default function DashboardPage() {
    const { data, error, loading, reload } = useFetch("/dashboard", { withDate: true });
    return (
        <AppShell title="Dashboard">
            {loading && <LoadingState />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (
                <div className="space-y-8">
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat label="Active projects" value={data.stats.activeProjects} note={`${data.stats.projects} total`} />
                        <Stat label="Open tasks" value={data.stats.openTasks} note={`${data.stats.doneTasks} done`} />
                        <Stat label="Due today" value={data.stats.dueToday} note="Not yet done" />
                        <Stat label="Overdue" value={data.stats.overdue} note="Past their due date" alert={data.stats.overdue > 0} />
                    </div>
                    <section>
                        <h2 className="mb-3 text-sm font-semibold text-zinc-950">{LOGIN_ENABLED ? "My next tasks" : "Next tasks"}</h2>
                        {data.myTasks.length ? <TaskList tasks={data.myTasks} onChanged={reload} /> : <EmptyState title={LOGIN_ENABLED ? "Nothing assigned to you" : "No open tasks"}>{LOGIN_ENABLED ? "Open tasks assigned to you appear here." : "Open tasks appear here."}</EmptyState>}
                    </section>
                    <section>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-zinc-950">Recent projects</h2>
                            <Link href="/projects" className="text-sm text-indigo-700 hover:underline">View all</Link>
                        </div>
                        {data.recentProjects.length
                            ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.recentProjects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
                            : <EmptyState title="No projects yet">Use “New project” to create your first one.</EmptyState>}
                    </section>
                </div>
            )}
        </AppShell>
    );
}
