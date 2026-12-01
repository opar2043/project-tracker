import Link from "next/link";
import { LuCalendar } from "react-icons/lu";
import { AvatarStack } from "@/components/shared/Avatars";
import HealthDot from "@/components/shared/HealthDot";
import { IssueProgress } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function ProjectCard({ project, heading: Heading = "h3" }) {
    const status = PROJECT_STATUS[project.status];
    const people = [project.owner, ...project.members].filter(Boolean);
    return (
        <Link href={`/projects/${project.id}`} className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors duration-150 hover:border-ring/50">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{[project.code, project.client].filter(Boolean).join(" · ")}</p>
                    <Heading className="text-base font-medium break-words text-foreground">{project.name}</Heading>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            {project.description && <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">{project.description}</p>}
            <div className="mt-auto pt-5">
                <IssueProgress project={project} />
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><HealthDot health={project.health} label={project.delayed ? "Delayed" : undefined} /><span>{project.openCount} open{project.overdueCount > 0 && <span className="font-medium text-danger-text"> · {project.overdueCount} overdue</span>}</span></div>
                <div className="mt-4 flex min-h-8 items-center justify-between gap-2 text-xs text-muted-foreground">
                    <AvatarStack people={people} />
                    {project.dueDate && <span className={cn("flex shrink-0 items-center gap-1.5", project.delayed && "font-medium text-danger-text")}><LuCalendar aria-hidden />{formatDate(project.dueDate)}</span>}
                </div>
            </div>
        </Link>
    );
}
