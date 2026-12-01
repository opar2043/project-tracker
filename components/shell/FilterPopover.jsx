"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import Field from "@/components/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { PROJECT_STATUS } from "@/lib/format";

const KEYS = ["status", "from", "to"];

// Filters live in the URL, so a filtered list can be bookmarked and shared.
export default function FilterPopover() {
    const pathname = usePathname();
    const router = useRouter();
    const params = useSearchParams();
    const [open, setOpen] = useState(false);
    const supported = pathname === "/projects";
    const count = supported ? KEYS.filter((key) => params.get(key)).length : 0;

    function apply(entries) {
        const next = new URLSearchParams(params);
        for (const key of KEYS) {
            if (entries[key]) next.set(key, entries[key]);
            else next.delete(key);
        }
        router.replace(next.size ? `${pathname}?${next}` : pathname);
        setOpen(false);
    }

    return (
        <Popover open={open && supported} onOpenChange={setOpen}>
            <PopoverTrigger disabled={!supported} title={supported ? undefined : "This page has no filters yet"} render={<Button variant="outline" className="max-md:size-9 max-md:p-0" />}>
                <LuSlidersHorizontal aria-hidden /><span className="max-md:sr-only">Filter{count ? ` (${count})` : ""}</span>
            </PopoverTrigger>
            <PopoverContent>
                <PopoverTitle className="mb-4 text-base font-medium">Filter projects</PopoverTitle>
                <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); apply(Object.fromEntries(new FormData(e.currentTarget))); }}>
                    <Field id="filter-status" label="Status">
                        <Select id="filter-status" name="status" defaultValue={params.get("status") || ""}>
                            <option value="">All statuses</option>
                            {Object.entries(PROJECT_STATUS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
                        </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field id="filter-from" label="Due from"><Input id="filter-from" name="from" type="date" defaultValue={params.get("from") || ""} /></Field>
                        <Field id="filter-to" label="Due to"><Input id="filter-to" name="to" type="date" defaultValue={params.get("to") || ""} /></Field>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => apply({})}>Clear</Button>
                        <Button type="submit">Apply</Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
