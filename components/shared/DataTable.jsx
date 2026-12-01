"use client";

import { cn } from "@/lib/utils";

// Clicks on a row's own controls, or the end of a text selection, do not count.
function isRowClick(event) {
    return !event.target.closest("a, button, select, input, label") && !window.getSelection()?.toString();
}

// columns: [{ key, header, cell?: (row) => node, className?, srHeader? }]
// `onRowClick` is a mouse shortcut: keep a link or button in the row for keyboards.
// `bare` drops the frame, for a table inside a card.
export default function DataTable({ columns, rows, rowKey = (row) => row.id, label, bare, onRowClick }) {
    return (
        <div className={cn("relative overflow-auto", !bare && "rounded-xl border border-border bg-surface")}>
            <table className="w-full text-left text-sm" aria-label={label}>
                <thead className="sticky top-0 z-10 bg-surface text-xs text-muted-foreground">
                    <tr className="border-b border-border">
                        {columns.map((c) => <th key={c.key} scope="col" className={cn("px-5 py-3 font-medium whitespace-nowrap", c.className)}>{c.srHeader ? <span className="sr-only">{c.header}</span> : c.header}</th>)}
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {rows.map((row) => (
                        <tr key={rowKey(row)} onClick={onRowClick && ((event) => isRowClick(event) && onRowClick(row))} className={cn("transition-colors duration-150 hover:bg-muted/50", onRowClick && "cursor-pointer")}>
                            {columns.map((c) => <td key={c.key} className={cn("px-5 py-3 text-foreground", c.className)}>{c.cell ? c.cell(row) : row[c.key]}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
