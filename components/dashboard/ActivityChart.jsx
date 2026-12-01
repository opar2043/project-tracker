"use client";

import { useId, useState } from "react";
import { LuChartSpline } from "react-icons/lu";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate, MONTHS } from "@/lib/format";
import { cn } from "@/lib/utils";

const PERIODS = [["weekly", "Weekly", "last 7 days"], ["monthly", "Monthly", "last 30 days"], ["yearly", "Yearly", "last 12 months"]];
const SERIES = [["logged", "Logged", "var(--chart-line)"], ["resolved", "Resolved", "var(--chart-second)"]];

const monthName = (key) => MONTHS[Number(key.slice(5, 7)) - 1];
const short = (key) => (key.length === 7 ? monthName(key) : `${key.slice(8)} ${monthName(key)}`);
const full = (key) => (key.length === 7 ? `${monthName(key)} ${key.slice(0, 4)}` : formatDate(key));

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    const point = payload[0].payload;
    return (
        <div className="rounded-lg bg-(--tooltip) px-3 py-2 text-xs text-white">
            <p className="mb-1 opacity-80">{full(label)}</p>
            {SERIES.map(([key, name, color]) => <p key={key} className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: color }} /><strong className="font-semibold">+{point[key]}</strong> {name.toLowerCase()}</p>)}
        </div>
    );
}

export default function ActivityChart({ chart }) {
    const id = useId();
    const [period, setPeriod] = useState("weekly");
    const { points, average, resolutionRate } = chart[period];
    const span = PERIODS.find(([key]) => key === period)[2];
    const empty = points.every((p) => !p.logged && !p.resolved);

    return (
        <section aria-labelledby={`${id}-title`} className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id={`${id}-title`} className="text-base font-medium text-foreground">Issue Activity</h2>
                <div role="group" aria-label="Period" className="flex rounded-lg bg-input-bg p-1">
                    {PERIODS.map(([key, label]) => <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)} className={cn("rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150", period === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{label}</button>)}
                </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
                <p className="flex items-center gap-2 text-muted-foreground" title={`Of the issues logged in the ${span}, the share no longer open`}><LuChartSpline className="size-4" aria-hidden />Resolution Rate</p>
                <ul className="flex gap-4 text-xs text-muted-foreground" aria-label="Legend">{SERIES.map(([key, name, color]) => <li key={key} className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: color }} />{name}</li>)}<li className="flex items-center gap-1.5"><span aria-hidden className="w-4 border-t border-dashed border-muted-foreground" />Avg logged</li></ul>
                <p className="font-semibold text-foreground">{resolutionRate === null ? "—" : `${resolutionRate}%`}</p>
            </div>
            <div className="relative mt-4 h-64" role="img" aria-label={`Issues logged and resolved, ${span}. The table after the chart has every value.`}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -18 }} accessibilityLayer={false}>
                        <defs>
                            {SERIES.map(([key, , color]) => <linearGradient key={key} id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.15} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient>)}
                        </defs>
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis dataKey="key" tickFormatter={short} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                        <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--text-muted)", strokeDasharray: "4 4" }} />
                        <ReferenceLine y={average} stroke="var(--text-muted)" strokeDasharray="4 4" strokeOpacity={0.7} />
                        {SERIES.map(([key, name, color]) => <Area key={key} type="monotone" dataKey={key} name={name} stroke={color} strokeWidth={2} fill={`url(#${id}-${key})`} activeDot={{ r: 5, stroke: "var(--surface)", strokeWidth: 2 }} animationDuration={400} />)}
                    </AreaChart>
                </ResponsiveContainer>
                {empty && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">No activity in the {span}</p>}
            </div>
            <table className="sr-only">
                <caption>Issue activity, {span}</caption>
                <thead><tr><th scope="col">Date</th><th scope="col">Logged</th><th scope="col">Resolved</th></tr></thead>
                <tbody>{points.map((p) => <tr key={p.key}><th scope="row">{full(p.key)}</th><td>{p.logged}</td><td>{p.resolved}</td></tr>)}</tbody>
            </table>
        </section>
    );
}
