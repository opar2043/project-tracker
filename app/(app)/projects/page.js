"use client";

import { useSearchParams } from "next/navigation";
import { LuFolder, LuSearchX } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import NewProjectButton from "@/components/NewProjectButton";
import ProjectCard from "@/components/ProjectCard";
import FilterChips from "@/components/shared/FilterChips";
import PageHeader from "@/components/shared/PageHeader";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { useFetch } from "@/lib/useFetch";

const TITLES = { created: "Created by Me", assigned: "Assigned to Me", archived: "Archived" };
const EMPTY = { archived: ["Nothing archived", "Archived projects are kept here with all their issues."] };

function inView(project, view, userId) {
    if (view === "created") return project.owner?.id === userId;
    if (view === "assigned") return project.members.some((m) => m.id === userId);
    return true;
}

export default function ProjectsPage() {
    const params = useSearchParams();
    const { user } = useAuth();
    const view = params.get("view");
    const { data, error, loading, reload } = useFetch(view === "archived" ? "/projects?view=archived" : "/projects");

    const [status, department, from, to] = ["status", "department", "from", "to"].map((key) => params.get(key) || "");
    const term = (params.get("q") || "").toLowerCase();
    const inScope = data?.projects.filter((p) => inView(p, view, user?.id));
    const shown = inScope?.filter((p) =>
        (!term || [p.name, p.description, p.code || "", p.client].some((text) => text.toLowerCase().includes(term))) &&
        (!status || p.status === status) &&
        (!department || p.department === department) &&
        (!from || (p.dueDate && p.dueDate >= from)) &&
        (!to || (p.dueDate && p.dueDate <= to)),
    );
    const [title, hint] = EMPTY[view] || (view ? ["No projects here", "Projects that match this list will appear here."] : ["No projects yet", "Use “New project” to create your first one."]);

    return (
        <>
            <PageHeader title={TITLES[view] || "All Projects"}><NewProjectButton /></PageHeader>
            <FilterChips projects={data?.projects} />
            {loading && <CardGridSkeleton />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {shown && (shown.length
                ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{shown.map((p) => <ProjectCard key={p.id} project={p} heading="h2" />)}</div>
                : inScope.length
                    ? <EmptyState icon={LuSearchX} title="No matching projects">Try a different search or filter.</EmptyState>
                    : <EmptyState icon={LuFolder} title={title}>{hint}</EmptyState>)}
        </>
    );
}
