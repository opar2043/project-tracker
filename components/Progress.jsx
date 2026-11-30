import { percent } from "@/lib/format";

export default function Progress({ done, total }) {
    const value = percent(done, total);
    return (
        <div>
            <div className="mb-1.5 flex justify-between text-xs text-zinc-500">
                <span>{total ? `${done} of ${total} tasks done` : "No tasks yet"}</span>
                <span className="tabular-nums">{value}%</span>
            </div>
            <div role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full bg-indigo-600 transition-[width]" style={{ width: `${value}%` }} />
            </div>
        </div>
    );
}
