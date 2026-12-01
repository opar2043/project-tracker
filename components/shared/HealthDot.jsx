const HEALTH = {
    green: { label: "On track", dot: "bg-success" },
    amber: { label: "At risk", dot: "bg-warning" },
    red: { label: "Off track", dot: "bg-danger" },
};

// Always paired with words, so health is never color alone.
export default function HealthDot({ health, label }) {
    const item = HEALTH[health];
    if (!item) return null;
    return <span className="inline-flex items-center gap-1.5 text-xs font-medium"><span aria-hidden className={`size-2 rounded-full ${item.dot}`} />{label || item.label}</span>;
}
