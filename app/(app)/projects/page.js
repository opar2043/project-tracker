"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import ProjectCard from "@/components/ProjectCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PROJECT_STATUS } from "@/lib/format";
import { useFetch } from "@/lib/useFetch";

export default function ProjectsPage() {
    const { data, error, loading, reload } = useFetch("/projects");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");

    const term = search.trim().toLowerCase();
    const shown = data?.projects.filter((p) =>
        (!status || p.status === status) &&
        (!term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)),
    );

    return (
        <AppShell title="Projects">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                <Input type="search" aria-label="Search projects" placeholder="Search projects" className="bg-white sm:max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
                <Select aria-label="Filter by status" className="sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="">All statuses</option>
                    {Object.entries(PROJECT_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                </Select>
            </div>
            {loading && <LoadingState />}
            {error && <ErrorState message={error} onRetry={reload} />}
            {shown && (shown.length
                ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
                : data.projects.length
                    ? <EmptyState title="No matching projects">Try a different search or status.</EmptyState>
                    : <EmptyState title="No projects yet">Use “New project” to create your first one.</EmptyState>)}
        </AppShell>
    );
}
