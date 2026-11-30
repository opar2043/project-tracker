import Link from "next/link";

export default function NotFound() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-2 bg-zinc-50 p-4 text-center">
            <h1 className="text-lg font-semibold text-zinc-950">Page not found</h1>
            <p className="text-sm text-zinc-500">The page you are looking for does not exist.</p>
            <Link href="/dashboard" className="mt-2 text-sm font-medium text-indigo-700 hover:underline">Go to dashboard</Link>
        </main>
    );
}
