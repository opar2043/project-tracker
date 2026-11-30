import Link from "next/link";
import { FiCalendar } from "react-icons/fi";
import Progress from "@/components/Progress";
import { Badge } from "@/components/ui/badge";
import { formatDate, PROJECT_STATUS, today } from "@/lib/format";

export default function ProjectCard({ project }) {
    const status = PROJECT_STATUS[project.status];
    const overdue = project.dueDate && project.status !== "completed" && project.dueDate < today();
    return (
        <Link href={`/projects/${project.id}`} className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none">
            <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 text-sm font-semibold break-words text-zinc-950">{project.name}</h3>
                <Badge className={status.className}>{status.label}</Badge>
            </div>
            {project.description && <p className="mt-1 line-clamp-2 text-sm break-words text-zinc-500">{project.description}</p>}
            <div className="mt-auto pt-4">
                <Progress done={project.doneCount} total={project.taskCount} />
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-zinc-500">
                    <span className="truncate">{project.owner?.name}</span>
                    {project.dueDate && <span className={`flex shrink-0 items-center gap-1 ${overdue ? "font-medium text-red-700" : ""}`}><FiCalendar />{formatDate(project.dueDate)}</span>}
                </div>
            </div>
        </Link>
    );
}
