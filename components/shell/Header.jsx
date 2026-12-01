"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LuBell, LuBellOff, LuChevronDown, LuLogOut, LuMenu, LuMoon, LuSearch, LuSun, LuUser } from "react-icons/lu";
import { useAuth } from "@/components/AuthProvider";
import { UserAvatar } from "@/components/shared/Avatars";
import { IconCircle } from "@/components/shared/states";
import FilterPopover from "@/components/shell/FilterPopover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { LOGIN_ENABLED } from "@/lib/config";
import { USER_ROLES } from "@/lib/domain";
import { toggleTheme } from "@/lib/theme";
import { useTheme } from "@/lib/useTheme";

function SearchForm() {
    const router = useRouter();
    const pathname = usePathname();
    const params = useSearchParams();
    const onProjects = pathname === "/projects";
    const query = (onProjects && params.get("q")) || "";

    function submit(event) {
        event.preventDefault();
        const next = new URLSearchParams(onProjects ? params : undefined);
        const q = new FormData(event.currentTarget).get("q").trim();
        if (q) next.set("q", q);
        else next.delete("q");
        router.push(next.size ? `/projects?${next}` : "/projects");
    }

    return (
        <form role="search" onSubmit={submit} className="relative max-w-md min-w-0 flex-1">
            <LuSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            {/* Keyed so the box follows the URL when filters are cleared. */}
            <input key={query} name="q" type="search" defaultValue={query} aria-label="Search projects" placeholder="Search projects…" className="h-10 w-full rounded-lg bg-input-bg pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground" />
        </form>
    );
}

function NotificationsButton() {
    const [open, setOpen] = useState(false);
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={<Button variant="outline" className="max-md:size-9 max-md:p-0" />}><LuBell aria-hidden /><span className="max-md:sr-only">Notification</span></PopoverTrigger>
            <PopoverContent>
                <PopoverTitle className="text-base font-medium">Notifications</PopoverTitle>
                <div className="flex flex-col items-center gap-3 py-6 text-center text-muted-foreground"><IconCircle icon={LuBellOff} />You have no notifications.</div>
                <Link href="/notifications" onClick={() => setOpen(false)} className="block rounded-lg border-t border-border pt-3 text-center font-medium text-info-text hover:underline">View all</Link>
            </PopoverContent>
        </Popover>
    );
}

function UserMenu() {
    const { user, logout } = useAuth();
    const theme = useTheme();
    if (!user) return null;
    const item = "gap-2.5 rounded-lg px-2.5 py-2";
    return (
        <DropdownMenu>
            <DropdownMenuTrigger className="flex shrink-0 items-center gap-2.5 rounded-lg p-1 text-left transition-colors duration-150 hover:bg-accent">
                <UserAvatar name={user.name} />
                <span className="sr-only">Account menu</span>
                <span className="max-w-44 max-lg:hidden">
                    <span className="block truncate text-sm font-medium text-foreground">{user.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
                </span>
                <LuChevronDown className="size-4 text-muted-foreground max-lg:hidden" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-xl border border-border p-2 shadow-md ring-0">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="space-y-1 px-2.5 py-2">
                        <span className="block truncate text-sm text-foreground">{user.name}</span>
                        <span className="block truncate font-normal">{user.email}</span>
                        <Badge tone="info">{USER_ROLES[user.role]}</Badge>
                    </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem className={item} render={<Link href="/profile" />}><LuUser aria-hidden />Profile</DropdownMenuItem>
                <DropdownMenuItem className={item} render={<Link href="/notifications/preferences" />}><LuBell aria-hidden />Notification Preferences</DropdownMenuItem>
                <DropdownMenuItem className={item} closeOnClick={false} onClick={toggleTheme}>{theme === "dark" ? <LuSun aria-hidden /> : <LuMoon aria-hidden />}{theme === "dark" ? "Light mode" : "Dark mode"}</DropdownMenuItem>
                {LOGIN_ENABLED && <><DropdownMenuSeparator /><DropdownMenuItem className={item} onClick={logout}><LuLogOut aria-hidden />Logout</DropdownMenuItem></>}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default function Header({ onOpenMenu }) {
    return (
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-2 border-b border-border bg-surface px-4 md:gap-3 md:px-6">
            <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={onOpenMenu}><LuMenu aria-hidden /></Button>
            <SearchForm />
            <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
                <FilterPopover />
                <NotificationsButton />
                <UserMenu />
            </div>
        </header>
    );
}
