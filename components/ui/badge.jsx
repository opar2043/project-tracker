import { cn } from "@/lib/utils";

// Soft tint with readable text. Solid color is reserved for `primary`.
const tones = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary text-primary-foreground",
  info: "bg-info/10 text-info-text dark:bg-info/20",
  success: "bg-success/10 text-success-text dark:bg-success/20",
  warning: "bg-warning/10 text-warning-text dark:bg-warning/20",
  danger: "bg-danger/10 text-danger-text dark:bg-danger/20",
};

export function Badge({ tone = "neutral", className, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

// Small navy count, as in the sidebar. Renders nothing at zero.
export function CountBadge({ count, label, className }) {
  if (!count) return null;
  return (
    <span className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums", className)}>
      {count > 99 ? "99+" : count}
      {label && <span className="sr-only"> {label}</span>}
    </span>
  );
}
