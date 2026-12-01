"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { LuFolder, LuSearchX, LuX } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import NewProjectButton from "@/components/NewProjectButton";
import ProjectCard from "@/components/ProjectCard";
import PageHeader from "@/components/shared/PageHeader";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { formatDate, PROJECT_STATUS } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";

const TITLES = { created: "Created by Me", assigned: "Assigned to Me", archived: "Archived" };

function inView(project, view, userId) {
    if (view === "created") return project.owner?.id === userId;
    if (view === "assigned") return project.members.some((m) => m.id === userId);
    return true;
}

export default function ProjectsPage() {
    const router = useRouter();
    const params = useSearchParams();
    const { user } = useAuth();
    const { data, error, loading, reload } = useFetch("/projects");

    const view = params.get("view");
    const q = params.get("q") || "";
    const status = params.get("status") || "";
    const from = params.get("from") || "";
    const to = params.get("to") || "";
    const term = q.toLowerCase();

    const inScope = data?.projects.filter((p) => inView(p, view, user?.id));
    const shown = inScope?.filter((p) =>
        (!term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)) &&
        (!status || p.status === status) &&
        (!from || (p.dueDate && p.dueDate >= from)) &&
        (!to || (p.dueDate && p.dueDate <= to)),
    );

    const chips = [
        q && ["q", `Search: ${q}`],
        status && ["status", `Status: ${PROJECT_STATUS[status]?.label || status}`],
        from && ["from", `Due from ${formatDate(from)}`],
        to && ["to", `Due to ${formatDate(to)}`],
    ].filter(Boolean);

    function remove(key) {
        const next = new URLSearchParams(params);
        next.delete(key);
        router.replace(next.size ? `/projects?${next}` : "/projects");
    }

    return (
        <>
            <PageHeader title={TITLES[view] || "All Projects"}><NewProjectButton /></PageHeader>
            {chips.length > 0 && (
                <ul className="mb-5 flex flex-wrap gap-2" aria-label="Active filters">
                    {chips.map(([key, label]) => (
                        <li key={key}><button type="button" onClick={() => remove(key)} aria-label={`Remove filter ${label}`} className="inline-flex items-center gap-1.5 rounded-full border border-input bg-surface px-3 py-1 text-sm text-foreground hover:bg-accent">{label}<LuX className="size-3.5" aria-hidden /></button></li>
                    ))}
                </ul>
            )}
            {view === "archived"
                ? <EmptyState icon={LuFolder} title="Nothing archived">Archiving projects is planned for Step 4.</EmptyState>
                : (
                    <>
                        {loading && <CardGridSkeleton />}
                        {error && <ErrorState message={error} onRetry={reload} />}
                        {shown && (shown.length
                            ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{shown.map((p) => <ProjectCard key={p.id} project={p} heading="h2" />)}</div>
                            : inScope.length
                                ? <EmptyState icon={LuSearchX} title="No matching projects">Try a different search or filter.</EmptyState>
                                : <EmptyState icon={LuFolder} title={view ? "No projects here" : "No projects yet"}>{view ? "Projects that match this list will appear here." : "Use “New project” to create your first one."}</EmptyState>)}
                    </>
                )}
        </>
    );
}
