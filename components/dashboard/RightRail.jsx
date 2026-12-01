"use client";

import Link from "next/link";
import { useState } from "react";
import { LuArrowLeftRight, LuChevronLeft, LuChevronRight, LuPlus } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import NewProjectButton from "@/components/NewProjectButton";
import { UserAvatar } from "@/components/shared/Avatars";
import HealthDot from "@/components/shared/HealthDot";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PROJECT_ROLES, USER_ROLES } from "@/lib/domain";
import { formatDate, formatDuration } from "@/lib/format";

function Profile() {
    const { user } = useAuth();
    if (!user) return null;
    return (
        <Link href="/profile" className="block rounded-xl transition-opacity duration-150 hover:opacity-90">
            <div className="relative h-24 rounded-xl bg-linear-to-r from-profile-from to-profile-to p-4">
                <p className="text-base font-medium text-foreground">Profile</p>
                <p className="text-xs text-foreground/75">Update your details</p>
                <UserAvatar name={user.name} size="xl" className="absolute right-4 -bottom-7 border-4 border-surface bg-[#e3e5fb] dark:bg-[#2e3366]" />
            </div>
            <div className="mt-3 min-h-10 pr-24">
                <p className="truncate text-base font-medium text-foreground">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{[user.designation || USER_ROLES[user.role], user.department].filter(Boolean).join(" · ")}</p>
            </div>
        </Link>
    );
}

// The Project Manager if there is one, otherwise the owner.
const lead = (project) => project.members.find((m) => m.role === "pm") || project.owner;

function Featured({ project, count, onStep }) {
    const person = lead(project);
    const arrow = "flex size-8 items-center justify-center rounded-full border border-input text-foreground transition-colors duration-150 hover:bg-accent disabled:opacity-40";
    return (
        <section aria-labelledby="featured-title">
            <div className="mb-3 flex items-center gap-2">
                <h2 id="featured-title" className="mr-auto text-base font-medium text-foreground">Active Project</h2>
                <button type="button" className={arrow} disabled={count < 2} aria-label="Previous project" onClick={() => onStep(-1)}><LuChevronLeft className="size-4" aria-hidden /></button>
                <button type="button" className={arrow} disabled={count < 2} aria-label="Next project" onClick={() => onStep(1)}><LuChevronRight className="size-4" aria-hidden /></button>
            </div>
            <Link href={`/projects/${project.id}`} className="block rounded-xl bg-linear-to-br from-featured-from to-featured-to p-5 text-white" aria-live="polite">
                <p className="flex items-center justify-between gap-2 text-sm"><span className="opacity-80">{project.code || "No code yet"}</span><HealthDot health={project.health} label={project.delayed ? "Delayed" : undefined} /></p>
                <p className="mt-4 line-clamp-2 text-xl font-semibold break-words">{project.name}</p>
                <p className="mt-1 truncate text-sm opacity-80">{person ? `${person.name} · ${person.role === "pm" ? PROJECT_ROLES.pm : "Owner"}` : "No owner"}</p>
                <div className="mt-5 flex items-center gap-3"><ProgressBar value={project.progress} label="Project progress" className="flex-1 bg-white/25" barClassName="bg-white" /><span className="text-sm font-medium tabular-nums">{project.progress}%</span></div>
                <p className="mt-4 text-xs opacity-80">Planned end: {formatDate(project.dueDate) || "Not set"}</p>
            </Link>
        </section>
    );
}

function Summary({ project }) {
    const end = project.actualEnd || project.forecastEnd;
    return (
        <section aria-label="Project summary" className="rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-3">
                <div><p className="text-xs text-muted-foreground">Progress</p><p className="text-2xl font-semibold text-foreground tabular-nums">{project.progress}%</p></div>
                <dl className="space-y-1 text-right text-xs">
                    <div className="flex justify-end gap-2"><dt className="text-muted-foreground">Resolution Rate</dt><dd className="font-medium text-foreground">{project.resolutionRate === null ? "—" : `${project.resolutionRate}%`}</dd></div>
                    <div className="flex justify-end gap-2"><dt className="text-muted-foreground">Avg Resolution Time</dt><dd className="font-medium text-foreground">{formatDuration(project.avgResolutionHours)}</dd></div>
                </dl>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4 text-sm">
                <div><p className="text-xs text-muted-foreground">Planned End</p><p className="font-medium text-foreground">{formatDate(project.dueDate) || "Not set"}</p></div>
                <LuArrowLeftRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="text-right"><p className="text-xs text-muted-foreground">{project.actualEnd ? "Actual End" : "Forecast End"}</p><p className="font-medium text-foreground" title={end ? undefined : "Needs open issues and some resolved in the last 4 weeks"}>{formatDate(end) || "—"}</p></div>
            </div>
        </section>
    );
}

export default function RightRail({ data, target, onTarget, onLog }) {
    const { isAdmin } = useAuth();
    const [index, setIndex] = useState(0);
    const { featured, loggable } = data;
    const project = featured[index % (featured.length || 1)];
    return (
        <aside aria-label="Profile and project" className="space-y-6 self-start rounded-xl border border-border bg-surface p-5">
            <Profile />
            {project && <Featured project={project} count={featured.length} onStep={(step) => setIndex((i) => (i + step + featured.length) % featured.length)} />}
            {project && <Summary project={project} />}
            {loggable.length > 0 && (
                <section aria-labelledby="quick-title">
                    <h2 id="quick-title" className="mb-3 text-base font-medium text-foreground">Quick Log</h2>
                    <div className="relative">
                        <span aria-hidden className="absolute top-1/2 left-3 size-2.5 -translate-y-1/2 rounded-full bg-chart-line" />
                        <Select aria-label="Project for the next issue" className="h-11 pl-8" value={target} onChange={(e) => onTarget(e.target.value)}>{loggable.map((p) => <option key={p.id} value={p.id}>{p.code ? `${p.code} · ${p.name}` : p.name}</option>)}</Select>
                    </div>
                </section>
            )}
            <div className="space-y-3">
                <Button size="lg" className="w-full" disabled={!loggable.length} onClick={onLog}><LuPlus aria-hidden />New Issue Log</Button>
                {(isAdmin || !loggable.length || featured.some((p) => p.canManage)) && <NewProjectButton variant="outline" size="lg" className="w-full" />}
            </div>
        </aside>
    );
}
