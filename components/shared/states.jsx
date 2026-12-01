import { LuCircleAlert, LuInbox } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const panel = "rounded-xl border border-border bg-surface";

export function IconCircle({ icon: Icon, className }) {
    return <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground", className)}><Icon className="size-5" aria-hidden /></span>;
}

export function CardGridSkeleton({ count = 3, className }) {
    return (
        <div role="status" aria-label="Loading" className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
            {Array.from({ length: count }, (_, i) => (
                <div key={i} className={`${panel} space-y-3 p-5`}><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-3/4" /><Skeleton className="h-2 w-full" /></div>
            ))}
        </div>
    );
}

export function ListSkeleton({ rows = 4 }) {
    return (
        <div role="status" aria-label="Loading" className={`${panel} divide-y divide-border`}>
            {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="flex items-center gap-3 p-4"><Skeleton className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-3 w-1/5" /></div></div>
            ))}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        <div role="alert" className={`${panel} flex flex-col items-center gap-3 p-8 text-center`}>
            <IconCircle icon={LuCircleAlert} className="bg-danger/10 text-danger-text" />
            <p className="text-sm text-foreground">{message}</p>
            {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
        </div>
    );
}

export function EmptyState({ icon = LuInbox, title, action, className, children }) {
    return (
        <div className={cn(panel, "flex flex-col items-center gap-3 p-8 text-center", className)}>
            <IconCircle icon={icon} />
            <div>
                <p className="text-sm font-medium text-foreground">{title}</p>
                {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
            </div>
            {action}
        </div>
    );
}
