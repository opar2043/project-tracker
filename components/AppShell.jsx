"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { FiCheckSquare, FiClock, FiGrid, FiLogOut, FiMenu, FiPlus, FiUsers } from "react-icons/fi";
import { toast } from "sonner";
import { useAuth } from "@/components/AuthProvider";
import ProjectDialog from "@/components/ProjectDialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LOGIN_ENABLED } from "@/lib/config";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Project Tracker";

export default function AppShell({ title, children }) {
    const pathname = usePathname();
    const router = useRouter();
    const { user, loading, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const [creating, setCreating] = useState(false);

    const nav = [
        { href: "/dashboard", label: "Dashboard", icon: FiGrid },
        { href: "/projects", label: "Projects", icon: FiCheckSquare },
        { href: "/today", label: "Today", icon: FiClock },
        ...(user?.role === "superadmin" ? [{ href: "/users", label: "Users", icon: FiUsers }] : []),
    ];

    // Close the menu on navigation: Next keeps hidden pages mounted with their state.
    const closeMenu = () => setMenuOpen(false);

    const sidebar = (
        <div className="flex h-full flex-col p-4">
            <Link href="/dashboard" onClick={closeMenu} className="mb-8 flex items-center gap-2 px-2 text-base font-semibold tracking-tight text-zinc-950">
                <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white"><FiCheckSquare /></span>
                {APP_NAME}
            </Link>
            <nav className="space-y-1">
                {nav.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                        <Link key={item.href} href={item.href} onClick={closeMenu} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-indigo-50 text-indigo-700" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"}`}>
                            <Icon className="size-4" />{item.label}
                        </Link>
                    );
                })}
            </nav>
            {LOGIN_ENABLED && <div className="mt-auto border-t border-zinc-200 pt-4">
                <div className="mb-3 px-2">
                    <p className="truncate text-sm font-medium text-zinc-900">{loading ? "Loading…" : user?.name}</p>
                    <p className="text-xs capitalize text-zinc-500">{user?.role}</p>
                </div>
                <Button variant="ghost" className="w-full justify-start text-zinc-600" onClick={logout}><FiLogOut />Log out</Button>
            </div>}
        </div>
    );

    return (
        <div className="min-h-screen bg-zinc-50">
            <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-zinc-200 bg-white md:block">{sidebar}</aside>
            <div className="md:pl-60">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white px-4 md:px-6">
                    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                        <SheetTrigger render={<Button variant="outline" size="icon" className="shrink-0 md:hidden" aria-label="Open navigation" />}><FiMenu /></SheetTrigger>
                        <SheetContent side="left" className="w-72 p-0">
                            <SheetTitle className="sr-only">Navigation</SheetTitle>
                            {sidebar}
                        </SheetContent>
                    </Sheet>
                    <h1 className="truncate text-base font-semibold tracking-tight text-zinc-950">{title}</h1>
                    <div className="ml-auto shrink-0"><Button disabled={!user} onClick={() => setCreating(true)}><FiPlus />New project</Button></div>
                </header>
                <main className="mx-auto max-w-[1200px] p-4 md:p-6">{children}</main>
            </div>
            <ProjectDialog
                open={creating}
                onOpenChange={setCreating}
                ownerId={user?.id}
                onSaved={(project) => {
                    toast.success("Project created.");
                    setCreating(false);
                    router.push(`/projects/${project.id}`);
                }}
            />
        </div>
    );
}
