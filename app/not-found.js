import Link from "next/link";

export default function NotFound() {
    return (
        <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-2 bg-canvas p-4 text-center">
            <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
            <p className="text-sm text-muted-foreground">The page you are looking for does not exist.</p>
            <Link href="/dashboard" className="mt-2 text-sm font-medium text-info-text hover:underline">Go to dashboard</Link>
        </div>
    );
}
