"use client";

import Link from "next/link";
import NewProjectButton from "@/components/NewProjectButton";
import ProjectCard from "@/components/ProjectCard";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import { CardGridSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/shared/states";
import TaskList from "@/components/TaskList";
import { LOGIN_ENABLED } from "@/lib/config";
import { useFetch } from "@/lib/useFetch";

// Step 5 rebuilds this page with charts and the right rail.
export default function DashboardPage() {
    const { data, error, loading, reload } = useFetch("/dashboard", { withDate: true });
    return (
        <>
            <PageHeader title="Dashboard"><NewProjectButton /></PageHeader>
            {loading && <div className="space-y-6"><CardGridSkeleton /><ListSkeleton /></div>}
            {error && <ErrorState message={error} onRetry={reload} />}
            {data && (
                <div className="space-y-8">
                    <div className="grid grid-cols-2 gap-4 md:gap-5 xl:grid-cols-4">
                        <StatCard label="Active projects" value={data.stats.activeProjects} note={`${data.stats.projects} total`} href="/projects?status=active" />
                        <StatCard label="Open tasks" value={data.stats.openTasks} note={`${data.stats.doneTasks} done`} />
                        <StatCard label="Due today" value={data.stats.dueToday} note="Not yet done" href="/today" />
                        <StatCard label="Overdue" value={data.stats.overdue} note="Past their due date" alert={data.stats.overdue > 0} href="/today" />
                    </div>
                    <section>
                        <h2 className="mb-4 text-lg font-semibold text-foreground">{LOGIN_ENABLED ? "My next tasks" : "Next tasks"}</h2>
                        {data.myTasks.length ? <TaskList tasks={data.myTasks} onChanged={reload} /> : <EmptyState title={LOGIN_ENABLED ? "Nothing assigned to you" : "No open tasks"}>{LOGIN_ENABLED ? "Open tasks assigned to you appear here." : "Open tasks appear here."}</EmptyState>}
                    </section>
                    <section>
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-foreground">Recent projects</h2>
                            <Link href="/projects" className="text-sm font-medium text-info-text hover:underline">View all</Link>
                        </div>
                        {data.recentProjects.length
                            ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.recentProjects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
                            : <EmptyState title="No projects yet">Use “New project” to create your first one.</EmptyState>}
                    </section>
                </div>
            )}
        </>
    );
}
