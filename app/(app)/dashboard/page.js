"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ActivityChart from "@/components/dashboard/ActivityChart";
import RecentIssues from "@/components/dashboard/RecentIssues";
import RightRail from "@/components/dashboard/RightRail";
import StatsStrip from "@/components/dashboard/StatsStrip";
import IssueDialog from "@/components/IssueDialog";
import FilterChips from "@/components/shared/FilterChips";
import { Button } from "@/components/ui/button";
import StatCard from "@/components/shared/StatCard";
import { CardGridSkeleton, ErrorState, ListSkeleton } from "@/components/shared/states";
import { useFetch } from "@/lib/useFetch";

export default function DashboardPage() {
    const params = useSearchParams();
    const { user, isAdmin } = useAuth();
    const path = user ? `/dashboard/${isAdmin ? "admin" : "me"}${params.size ? `?${params}` : ""}` : null;
    const { data, error, loading, reload } = useFetch(path);
    const [chosen, setChosen] = useState(null);
    const [logging, setLogging] = useState(false);
    // Fall back when the chosen project is filtered out.
    const target = data?.loggable.some((p) => p.id === chosen) ? chosen : data?.loggable[0]?.id || "";

    return (
        <>
            <h1 className="sr-only">Dashboard</h1>
            <FilterChips projects={data?.loggable} />
            {error && <ErrorState message={error} onRetry={reload} />}
            {(loading || !user) && !error && <div className="space-y-6"><CardGridSkeleton /><ListSkeleton rows={6} /></div>}
            {data && data.loggable.length > 0 && <Button size="lg" className="mb-5 w-full xl:hidden" onClick={() => setLogging(true)}><LuPlus aria-hidden />New Issue Log</Button>}
            {data && (
                <div className="grid items-start gap-6 xl:grid-cols-3">
                    <div className="min-w-0 space-y-6 xl:col-span-2">
                        <div className="grid gap-5 sm:grid-cols-3">
                            {data.kpis.map((k) => <StatCard key={k.label} label={k.label} value={k.value} series={k.series} href={k.href} />)}
                        </div>
                        <ActivityChart chart={data.chart} />
                        <RecentIssues recent={data.recent} today={data.today} />
                        <StatsStrip stats={data.stats} />
                    </div>
                    <RightRail data={data} target={target} onTarget={setChosen} onLog={() => setLogging(true)} />
                    <IssueDialog open={logging} onOpenChange={setLogging} projects={data.loggable} projectId={target} onSaved={(issue) => { toast.success(`${issue.issueId} logged.`); reload(); }} />
                </div>
            )}
        </>
    );
}
