"use client";

import { useId } from "react";

// A wordless trend line. The number beside it carries the value.
export default function Sparkline({ values, label, width = 88, height = 40 }) {
    const id = useId();
    if (!values || values.length < 2) return null;
    const pad = 3;
    const min = Math.min(...values);
    const span = Math.max(...values) - min;
    const points = values.map((value, i) => [
        pad + (i / (values.length - 1)) * (width - pad * 2),
        // A flat series sits in the middle instead of on the floor.
        span ? height - pad - ((value - min) / span) * (height - pad * 2) : height / 2,
    ]);
    const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const [endX, endY] = points.at(-1);
    return (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: from ${values[0]} to ${values.at(-1)} over ${values.length} days`} className="min-w-0 shrink text-chart-line">
            <title>{`${label}: ${values.join(", ")}`}</title>
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="currentColor" stopOpacity="0.15" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={`${line} L${endX.toFixed(1)} ${height} L${pad} ${height} Z`} fill={`url(#${id})`} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={endX} cy={endY} r="2.5" fill="currentColor" />
        </svg>
    );
}
