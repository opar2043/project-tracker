import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({ rows = 3 }) {
    return (
        <div className="space-y-3" role="status" aria-label="Loading">
            {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-800">{message}</p>
            {onRetry && <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>Try again</Button>}
        </div>
    );
}

export function EmptyState({ title, children }) {
    return (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
            <p className="text-sm font-medium text-zinc-900">{title}</p>
            {children && <div className="mt-1 text-sm text-zinc-500">{children}</div>}
        </div>
    );
}
