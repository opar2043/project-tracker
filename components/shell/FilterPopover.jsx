"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import Field from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { FILTERS, filterOptions } from "@/lib/filters";
import { useFetch } from "@/lib/useFetch";

// Mounted only while open, so the project list loads on demand.
function FilterForm({ fields, params, onApply }) {
    const needsProjects = fields.some((f) => f.source);
    const { data } = useFetch(needsProjects ? "/projects" : null);
    const projects = data?.projects || [];
    const dates = fields.filter((f) => f.type === "date");
    return (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onApply(Object.fromEntries(new FormData(e.currentTarget))); }}>
            {fields.filter((f) => f.type !== "date").map((f) => (
                <Field key={f.key} id={`filter-${f.key}`} label={f.label}>
                    {/* Re-keyed when options arrive so the saved choice is selected. */}
                    <Select key={projects.length} id={`filter-${f.key}`} name={f.key} defaultValue={params.get(f.key) || ""}>
                        <option value="">{f.all}</option>
                        {filterOptions(f, projects).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </Select>
                </Field>
            ))}
            {dates.length > 0 && <div className="grid grid-cols-2 gap-3">{dates.map((f) => <Field key={f.key} id={`filter-${f.key}`} label={f.label}><Input id={`filter-${f.key}`} name={f.key} type="date" defaultValue={params.get(f.key) || ""} /></Field>)}</div>}
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => onApply({})}>Clear</Button>
                <Button type="submit">Apply</Button>
            </div>
        </form>
    );
}

// Filters live in the URL, so a filtered page can be bookmarked and shared.
export default function FilterPopover() {
    const pathname = usePathname();
    const router = useRouter();
    const params = useSearchParams();
    const [open, setOpen] = useState(false);
    const fields = FILTERS[pathname];
    const count = fields ? fields.filter((f) => params.get(f.key)).length : 0;

    function apply(entries) {
        const next = new URLSearchParams(params);
        next.delete("page");
        for (const { key } of fields) {
            if (entries[key]) next.set(key, entries[key]);
            else next.delete(key);
        }
        router.replace(next.size ? `${pathname}?${next}` : pathname);
        setOpen(false);
    }

    return (
        <Popover open={open && Boolean(fields)} onOpenChange={setOpen}>
            <PopoverTrigger disabled={!fields} title={fields ? undefined : "This page has no filters"} render={<Button variant="outline" className="max-md:size-9 max-md:p-0" />}>
                <LuSlidersHorizontal aria-hidden /><span className="max-md:sr-only">Filter{count ? ` (${count})` : ""}</span>
            </PopoverTrigger>
            <PopoverContent>
                <PopoverTitle className="mb-4 text-base font-medium">Filter</PopoverTitle>
                {fields && <FilterForm fields={fields} params={params} onApply={apply} />}
            </PopoverContent>
        </Popover>
    );
}
