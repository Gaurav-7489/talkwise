"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useLive, type UnreadCounts } from "@/components/providers/live-provider";
import { NotificationBell } from "@/components/layout/notification-bell";
import { AccountMenu, type ShellUser } from "@/components/layout/account-menu";
import { ADMIN_NAV, MOBILE_NAV, PRIMARY_NAV, SECONDARY_NAV, isActivePath, type NavItem } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "talkwise:sidebar-collapsed";

export function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const { counts } = useLive();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a persisted UI preference after hydration
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  function toggleCollapsed() {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  }

  const secondary = user.role === "admin" ? [...SECONDARY_NAV, ADMIN_NAV] : SECONDARY_NAV;

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-surface transition-[width] duration-200 lg:flex",
          collapsed ? "w-[68px]" : "w-60",
        )}
        aria-label="Sidebar"
      >
        <div className={cn("flex h-16 items-center border-b px-4", collapsed ? "justify-center" : "justify-between")}>
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold" aria-label="TalkWise home">
            <LogoMark />
            {!collapsed && <span className="text-[17px] tracking-tight">TalkWise</span>}
          </Link>
          {!collapsed && (
            <Button variant="ghost" size="icon-sm" onClick={toggleCollapsed} aria-label="Collapse sidebar">
              <PanelLeftClose />
            </Button>
          )}
        </div>
        <nav aria-label="Primary" className="flex-1 overflow-y-auto p-3">
          <NavList items={PRIMARY_NAV} pathname={pathname} counts={counts} collapsed={collapsed} />
          <div className="my-3 h-px bg-border" />
          <NavList items={secondary} pathname={pathname} counts={counts} collapsed={collapsed} />
        </nav>
        {collapsed && (
          <div className="flex justify-center border-t p-3">
            <Button variant="ghost" size="icon-sm" onClick={toggleCollapsed} aria-label="Expand sidebar">
              <PanelLeftOpen />
            </Button>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/75 sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Main TalkWise navigation</SheetDescription>
              <div className="flex h-16 items-center gap-2 border-b px-4 font-semibold">
                <LogoMark /> TalkWise
              </div>
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto p-3" onClick={() => setMobileOpen(false)}>
                <NavList items={PRIMARY_NAV} pathname={pathname} counts={counts} collapsed={false} />
                <div className="my-3 h-px bg-border" />
                <NavList items={secondary} pathname={pathname} counts={counts} collapsed={false} />
              </nav>
            </SheetContent>
          </Sheet>
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold lg:hidden" aria-label="TalkWise home">
            <LogoMark className="size-6" />
          </Link>
          <div className="flex-1" />
          <NotificationBell />
          <AccountMenu user={user} />
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {MOBILE_NAV.map((item) => {
          const active = isActivePath(pathname, item.href);
          const badge = item.badge ? counts[item.badge] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
              {badge > 0 && (
                <span className="absolute top-1 left-1/2 ml-1.5 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function NavList({
  items,
  pathname,
  counts,
  collapsed,
}: {
  items: NavItem[];
  pathname: string;
  counts: UnreadCounts;
  collapsed: boolean;
}) {
  return (
    <ul className="grid gap-0.5">
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        const badge = item.badge ? counts[item.badge] : 0;
        const link = (
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
              active ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              collapsed && "justify-center px-0",
            )}
          >
            <item.icon className="size-[18px] shrink-0" aria-hidden />
            {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
            {badge > 0 &&
              (collapsed ? (
                <span className="absolute top-1.5 right-2 size-2 rounded-full bg-primary" aria-label={`${badge} unread`} />
              ) : (
                <span className="ml-auto rounded-full bg-primary px-1.5 text-[11px] leading-5 text-primary-foreground">
                  {badge > 99 ? "99+" : badge}
                </span>
              ))}
          </Link>
        );
        return (
          <li key={item.href}>
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}
