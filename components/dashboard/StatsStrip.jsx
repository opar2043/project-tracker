import { LuCircleCheck, LuFolder, LuListChecks, LuUsers } from "react-icons/lu";
import { IconCircle } from "@/components/shared/states";

const ITEMS = [["projects", "Total Projects", LuFolder], ["logged", "Issues Logged", LuListChecks], ["resolved", "Resolved", LuCircleCheck], ["members", "Team Members", LuUsers]];

export default function StatsStrip({ stats }) {
    return (
        <ul className="grid grid-cols-2 gap-5 rounded-xl border border-border bg-surface p-5 md:grid-cols-4">
            {ITEMS.map(([key, label, icon]) => (
                <li key={key} className="flex items-center gap-3">
                    <IconCircle icon={icon} />
                    <div className="min-w-0"><p className="text-xl font-semibold text-foreground tabular-nums">{stats[key]}</p><p className="text-xs text-muted-foreground">{label}</p></div>
                </li>
            ))}
        </ul>
    );
}
