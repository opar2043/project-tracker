import { cn } from "@/lib/utils";

export function ProgressBar({ value, label = "Progress", className, trackClassName, barClassName }) {
    return (
        <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={cn("h-1.5 overflow-hidden rounded-full bg-chart-line/15", trackClassName, className)}>
            <div className={cn("h-full rounded-full bg-chart-line transition-[width] duration-150", barClassName)} style={{ width: `${value}%` }} />
        </div>
    );
}

export function IssueProgress({ project }) {
    return (
        <div>
            <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                <span>{project.issueCount ? `${project.doneCount} of ${project.issueCount} issues done` : "No issues yet"}</span>
                <span className="tabular-nums">{project.progress}%</span>
            </div>
            <ProgressBar value={project.progress} />
        </div>
    );
}
