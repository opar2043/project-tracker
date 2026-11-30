import { Suspense } from "react";
import { AuthProvider } from "@/components/AuthProvider";

// The Suspense boundary is required by Cache Components: the shell reads the
// pathname, which is unknown at build time for /projects/[id].
export default function AppLayout({ children }) {
    return (
        <AuthProvider>
            <Suspense fallback={<div className="min-h-screen bg-zinc-50" />}>{children}</Suspense>
        </AuthProvider>
    );
}
