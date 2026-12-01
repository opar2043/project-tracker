"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LuX } from "react-icons/lu";
import { activeFilters } from "@/lib/filters";

export default function FilterChips({ projects }) {
    const pathname = usePathname();
    const router = useRouter();
    const params = useSearchParams();
    const q = params.get("q");
    const chips = [...(q ? [["q", `Search: ${q}`]] : []), ...activeFilters(pathname, params, projects)];
    if (!chips.length) return null;

    function remove(key) {
        const next = new URLSearchParams(params);
        next.delete(key);
        next.delete("page");
        router.replace(next.size ? `${pathname}?${next}` : pathname);
    }

    return (
        <ul className="mb-5 flex flex-wrap gap-2" aria-label="Active filters">
            {chips.map(([key, label]) => (
                <li key={key}><button type="button" onClick={() => remove(key)} className="inline-flex items-center gap-1.5 rounded-full border border-input bg-surface px-3 py-1 text-sm text-foreground hover:bg-accent"><span className="sr-only">Remove filter </span>{label}<LuX className="size-3.5" aria-hidden /></button></li>
            ))}
        </ul>
    );
}
