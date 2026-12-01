import Link from "next/link";
import Sparkline from "@/components/shared/Sparkline";
import { cn } from "@/lib/utils";

export default function StatCard({ label, value, note, series, href, alert }) {
    const body = (
        <>
            <div className="shrink-0">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className={cn("mt-1 text-2xl font-semibold tabular-nums", alert ? "text-danger-text" : "text-foreground")}>{value}</p>
                {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
            </div>
            <Sparkline values={series} label={label} />
        </>
    );
    const className = "flex items-center justify-between gap-2 overflow-hidden rounded-xl border border-border bg-surface p-5";
    return href
        ? <Link href={href} className={cn(className, "transition-colors duration-150 hover:border-ring/50")}>{body}</Link>
        : <div className={className}>{body}</div>;
}
