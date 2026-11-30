import { cn } from "@/lib/utils";

// Native select: accessible and mobile-friendly without extra code.
export function Select({ className, ...props }) {
  return <select className={cn("h-8 w-full rounded-lg border border-input bg-white px-2.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm", className)} {...props} />;
}
