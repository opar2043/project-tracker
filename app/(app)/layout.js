import { Suspense } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import AppShell, { ShellFallback } from "@/components/shell/AppShell";

// The Suspense boundary is required by Cache Components: the shell reads the
// URL, which is unknown at build time. AuthProvider sits inside it so the user
// cannot load before the shell has hydrated.
export default function AppLayout({ children }) {
    return (
        <Suspense fallback={<ShellFallback />}>
            <AuthProvider>
                <AppShell>{children}</AppShell>
            </AuthProvider>
        </Suspense>
    );
}
