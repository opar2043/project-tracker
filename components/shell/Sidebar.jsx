"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { LuChevronDown, LuCircleHelp, LuLogOut } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import { APP_NAME, LogoMark } from "@/components/shared/Logo";
import { NAV } from "@/components/shell/nav";
import { CountBadge } from "@/components/ui/badge";
import { LOGIN_ENABLED } from "@/lib/config";
import { useFetch } from "@/lib/useFetch";
import { cn } from "@/lib/utils";

const row = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors duration-150";
const idle = "text-muted-foreground hover:bg-accent hover:text-foreground";
const selected = "bg-primary text-primary-foreground";

// Keeps the count fresh after any change made in this tab.
function useDueCount() {
    const { data, reload } = useFetch("/dashboard", { withDate: true });
    useEffect(() => {
        window.addEventListener("pt:changed", reload);
        return () => window.removeEventListener("pt:changed", reload);
    }, [reload]);
    return data ? data.stats.dueToday + data.stats.overdue : 0;
}

function NavGroup({ item, active, onNavigate }) {
    const pathname = usePathname();
    const view = useSearchParams().get("view");
    const [toggled, setToggled] = useState(null);
    const open = toggled ?? active;
    const Icon = item.icon;
    const current = view && pathname === item.href ? `${pathname}?view=${view}` : pathname;
    const id = useId();
    return (
        <li>
            <div className={cn(row, "pr-1", active ? selected : idle)}>
                <Link href={item.children[0].href} onClick={() => { setToggled(true); onNavigate?.(); }} className="flex flex-1 items-center gap-3 self-stretch rounded-lg"><Icon className="size-5 shrink-0" aria-hidden />{item.label}</Link>
                <button type="button" aria-expanded={open} aria-controls={id} aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`} onClick={() => setToggled(!open)} className="flex size-9 items-center justify-center rounded-lg"><LuChevronDown className={cn("size-4 transition-transform duration-150", open && "rotate-180")} aria-hidden /></button>
            </div>
            <ul id={id} hidden={!open} className="mt-1 ml-[22px] border-l border-border pl-4">
                {item.children.map((child) => {
                    const isCurrent = current === child.href;
                    return (
                        <li key={child.href}>
                            <Link href={child.href} onClick={onNavigate} aria-current={isCurrent ? "page" : undefined} className={cn("block rounded-lg px-3 py-2 text-sm transition-colors duration-150", isCurrent ? "font-medium text-foreground" : idle)}>{child.label}</Link>
                        </li>
                    );
                })}
            </ul>
        </li>
    );
}

export default function Sidebar({ onNavigate }) {
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const due = useDueCount();
    const [menuOpen, setMenuOpen] = useState(true);
    const menuId = useId();
    const isAdmin = user?.role === "superadmin";
    const allowed = (item) => !item.adminOnly || isAdmin;

    return (
        <div className="flex h-full flex-col bg-surface">
            <Link href="/dashboard" onClick={onNavigate} className="flex h-[72px] shrink-0 items-center gap-3 px-6">
                <LogoMark className="h-8 w-auto" />
                <span className="text-base font-semibold text-foreground">{APP_NAME}</span>
            </Link>
            <nav aria-label="Main" className="flex-1 overflow-y-auto px-4 pb-4">
                <button type="button" aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(!menuOpen)} className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground">
                    Menu<LuChevronDown className={cn("size-4 transition-transform duration-150", menuOpen && "rotate-180")} aria-hidden />
                </button>
                <ul id={menuId} hidden={!menuOpen} className="space-y-1">
                    {NAV.filter(allowed).map((item) => {
                        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                        if (item.children) return <NavGroup key={item.href} item={{ ...item, children: item.children.filter(allowed) }} active={active} onNavigate={onNavigate} />;
                        const Icon = item.icon;
                        return (
                            <li key={item.href}>
                                <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn(row, active ? selected : idle)}>
                                    <Icon className="size-5 shrink-0" aria-hidden />
                                    <span className="flex-1">{item.label}</span>
                                    {item.badge === "due" && <CountBadge count={due} label="due or overdue" className={active ? "bg-primary-foreground text-primary" : undefined} />}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="shrink-0 space-y-1 border-t border-border p-4">
                <Link href="/help" onClick={onNavigate} aria-current={pathname === "/help" ? "page" : undefined} className={cn(row, pathname === "/help" ? selected : idle)}><LuCircleHelp className="size-5" aria-hidden />Help &amp; Support</Link>
                {LOGIN_ENABLED && <button type="button" onClick={logout} className={cn(row, idle, "w-full")}><LuLogOut className="size-5" aria-hidden />Logout</button>}
            </div>
        </div>
    );
}
