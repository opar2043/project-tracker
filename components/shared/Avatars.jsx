import { cn } from "@/lib/utils";

const initials = (name = "") => name.trim().split(/\s+/).map((w) => Array.from(w)[0]).filter(Boolean).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase() || "?";

const sizes = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-14 text-lg", xl: "size-20 text-2xl" };

export function UserAvatar({ name, size = "md", className }) {
    return <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-full bg-info/15 font-medium text-info-text select-none dark:bg-info/25", sizes[size], className)}>{initials(name)}</span>;
}

export function AvatarStack({ people, max = 4 }) {
    if (!people?.length) return null;
    const extra = people.length - max;
    return (
        <span className="flex -space-x-2" role="img" aria-label={people.map((p) => p.name).join(", ")} title={people.map((p) => p.name).join(", ")}>
            {people.slice(0, max).map((p) => <span key={p.id} className="rounded-full bg-surface p-0.5"><UserAvatar name={p.name} size="sm" /></span>)}
            {extra > 0 && <span className="rounded-full bg-surface p-0.5"><span className="flex size-7 items-center justify-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground">+{extra}</span></span>}
        </span>
    );
}
