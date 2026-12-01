"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Header from "@/components/shell/Header";
import Sidebar from "@/components/shell/Sidebar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export default function AppShell({ children }) {
    const [drawer, setDrawer] = useState(false);
    const { migrationPending } = useAuth();
    return (
        <div className="min-h-screen bg-canvas">
            <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
            <aside className="fixed inset-y-0 left-0 hidden w-70 border-r border-border lg:block"><Sidebar /></aside>
            <Sheet open={drawer} onOpenChange={setDrawer}>
                <SheetContent side="left" className="w-70 p-0">
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <Sidebar onNavigate={() => setDrawer(false)} />
                </SheetContent>
            </Sheet>
            <div className="lg:pl-70">
                <Header onOpenMenu={() => setDrawer(true)} />
                <main id="content" tabIndex={-1} className="mx-auto max-w-[1440px] p-4 outline-none md:p-6">
                    {migrationPending && <p role="status" className="mb-5 rounded-xl border border-warning/40 bg-warning/10 px-5 py-3 text-sm text-warning-text">Some older projects or tasks are not upgraded yet. Run <code>npm run migrate -- --dry-run</code> to preview, then <code>npm run migrate</code>.</p>}
                    {children}
                </main>
            </div>
        </div>
    );
}

// Static frame shown until the shell can read the URL.
export function ShellFallback() {
    return (
        <div className="min-h-screen bg-canvas">
            <div className="fixed inset-y-0 left-0 hidden w-70 border-r border-border bg-surface lg:block" />
            <div className="h-[72px] border-b border-border bg-surface lg:ml-70" />
        </div>
    );
}
