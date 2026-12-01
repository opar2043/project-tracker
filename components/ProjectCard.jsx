import Link from "next/link";
import { LuCalendar } from "react-icons/lu";
import { AvatarStack } from "@/components/shared/Avatars";
import { TaskProgress } from "@/components/shared/ProgressBar";
import { Badge } from "@/components/ui/badge";
import { formatDate, PROJECT_STATUS, today } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function ProjectCard({ project, heading: Heading = "h3" }) {
    const status = PROJECT_STATUS[project.status];
    const overdue = project.dueDate && project.status !== "completed" && project.dueDate < today();
    const people = [project.owner, ...project.members].filter(Boolean);
    return (
        <Link href={`/projects/${project.id}`} className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors duration-150 hover:border-ring/50">
            <div className="flex items-start justify-between gap-3">
                <Heading className="min-w-0 text-base font-medium break-words text-foreground">{project.name}</Heading>
                <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            {project.description && <p className="mt-1 line-clamp-2 text-sm break-words text-muted-foreground">{project.description}</p>}
            <div className="mt-auto pt-5">
                <TaskProgress done={project.doneCount} total={project.taskCount} />
                <div className="mt-4 flex min-h-8 items-center justify-between gap-2 text-xs text-muted-foreground">
                    <AvatarStack people={people} />
                    {project.dueDate && <span className={cn("flex shrink-0 items-center gap-1.5", overdue && "font-medium text-danger-text")}><LuCalendar aria-hidden />{overdue && "Overdue · "}{formatDate(project.dueDate)}</span>}
                </div>
            </div>
        </Link>
    );
}
