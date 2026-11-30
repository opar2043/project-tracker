import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }) {
  return <textarea className={cn("min-h-20 py-2 w-full rounded-lg border border-input bg-white px-2.5 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm", className)} {...props} />;
}
