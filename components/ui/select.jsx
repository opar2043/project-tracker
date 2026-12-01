import { cn } from "@/lib/utils";

// Native select: accessible and mobile-friendly without extra code.
export function Select({ className, ...props }) {
  return <select className={cn("h-9 w-full rounded-lg border text-foreground border-input bg-surface px-2.5 text-base transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm", className)} {...props} />;
}
