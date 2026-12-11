"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  CalendarCheck,
  Compass,
  FlaskConical,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LibraryBig,
  LineChart,
  Loader2,
  LogOut,
  Menu,
  MessagesSquare,
  Moon,
  PhoneIncoming,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserRound,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PersonAvatar } from "@/components/demo/avatar";
import { NotificationGlyph } from "@/components/demo/notification-glyph";
import { markAllNotificationsRead, markNotificationRead, resetDemo, simulateIncomingCall, simulateIncomingRequest, useDemo } from "@/lib/demo/store";
import { unreadCounts } from "@/lib/demo/selectors";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { logout } from "@/lib/auth/actions";

type Badge = "messages" | "requests" | "notifications";
type Item = { href: string; label: string; icon: LucideIcon; badge?: Badge };

const GROUPS: { label: string; items: Item[] }[] = [
  {
    label: "Learn",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/discover", label: "Discover", icon: Compass },
      { href: "/match", label: "Smart match", icon: Sparkles },
      { href: "/topics", label: "Topics", icon: LibraryBig },
    ],
  },
  {
    label: "Connect",
    items: [
      { href: "/requests", label: "Requests", icon: Inbox, badge: "requests" },
      { href: "/messages", label: "Messages", icon: MessagesSquare, badge: "messages" },
      { href: "/sessions", label: "Sessions", icon: CalendarCheck },
    ],
  },
  {
    label: "You",
    items: [
      { href: "/progress", label: "Progress", icon: LineChart },
      { href: "/profile", label: "Profile", icon: UserRound },
      { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/help", label: "Help", icon: HelpCircle },
    ],
  },
];

const ADMIN: Item = { href: "/admin", label: "Administration", icon: Shield };

const MOBILE: Item[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/messages", label: "Messages", icon: MessagesSquare, badge: "messages" },
  { href: "/sessions", label: "Sessions", icon: CalendarCheck },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(href + "/");
}

/** Signs out through the server action, which clears the cookie and returns to /login. */
function useLogout() {
  const [pending, start] = useTransition();
  return { pending, signOut: () => start(() => logout()) };
}

export function DemoShell({ children, signedInAs }: { children: React.ReactNode; signedInAs: string }) {
  const pathname = usePathname();
  const state = useDemo();
  const counts = unreadCounts(state);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const { pending: signingOut, signOut } = useLogout();
  const isChat = pathname.startsWith("/messages/");
  const isInbox = isChat || pathname === "/messages";

  const nav = (onNavigate?: () => void) => (
    <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin" onClick={onNavigate}>
      {GROUPS.map((g) => (
        <div key={g.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">{g.label}</p>
          <NavList items={g.items} pathname={pathname} counts={counts} />
        </div>
      ))}
      {state.me.role === "admin" && (
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/80 uppercase">Admin</p>
          <NavList items={[ADMIN]} pathname={pathname} counts={counts} />
        </div>
      )}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-surface lg:flex" aria-label="Sidebar">
        <div className="flex h-16 items-center px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-semibold" aria-label="TalkWise home">
            <LogoMark className="size-8" />
            <span className="text-[17px] tracking-tight">TalkWise</span>
          </Link>
        </div>
        {nav()}
        <div className="flex items-center gap-1 border-t p-3">
          <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 transition-colors hover:bg-accent">
            <PersonAvatar name={state.me.name} hue={state.me.hue} size="sm" status={!state.settings.showOnline || state.me.availability === "away" ? "offline" : state.me.availability === "busy" ? "busy" : "online"} />
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{state.me.name}</p>
              <p className="truncate text-xs text-muted-foreground">@{state.me.username}</p>
            </div>
          </Link>
          <Button variant="ghost" size="icon-sm" aria-label="Log out" title="Log out" onClick={signOut} disabled={signingOut}>
            {signingOut ? <Loader2 className="animate-spin" /> : <LogOut />}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <DemoBanner onReset={() => setResetOpen(true)} />
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Main TalkWise navigation</SheetDescription>
              <div className="flex h-16 items-center gap-2.5 border-b px-5 font-semibold">
                <LogoMark className="size-8" /> TalkWise
              </div>
              {nav(() => setMobileOpen(false))}
              <div className="border-t p-3">
                <Button variant="ghost" className="w-full justify-start" onClick={signOut} disabled={signingOut}>
                  {signingOut ? <Loader2 className="animate-spin" /> : <LogOut />} Log out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
          <Link href="/dashboard" className="lg:hidden" aria-label="TalkWise home">
            <LogoMark className="size-7" />
          </Link>
          <GlobalSearch />
          <div className="flex-1 md:hidden" />
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/match">
              <Sparkles /> Find a partner
            </Link>
          </Button>
          <ThemeToggle />
          <NotificationMenu />
          <AccountMenu onReset={() => setResetOpen(true)} signedInAs={signedInAs} onSignOut={signOut} />
        </header>

        <main
          id="main"
          className={cn(
            "mx-auto w-full flex-1",
            isInbox ? "max-w-6xl px-0 sm:px-6 sm:pt-6 lg:pb-6" : "max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:pb-12",
          )}
        >
          {children}
        </main>
      </div>

      <nav
        aria-label="Quick navigation"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden",
          isChat && "hidden",
        )}
      >
        {MOBILE.map((item) => {
          const active = isActive(pathname, item.href);
          const badge = item.badge ? counts[item.badge] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors", active ? "text-primary" : "text-muted-foreground")}
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
              {badge > 0 && (
                <span className="absolute top-1 left-1/2 ml-1.5 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">{badge}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              Everything you changed in this browser (messages, requests, sessions and settings) goes back to the original sample data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resetDemo();
                toast.success("Demo data reset");
              }}
            >
              Reset data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NavList({ items, pathname, counts }: { items: Item[]; pathname: string; counts: Record<Badge, number> }) {
  return (
    <ul className="grid grid-cols-1 gap-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const badge = item.badge ? counts[item.badge] : 0;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                active ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {active && <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-primary" aria-hidden />}
              <item.icon className="size-[18px] shrink-0" aria-hidden />
              <span className="truncate">{item.label}</span>
              {badge > 0 && (
                <span className="ml-auto min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-primary-foreground tabular-nums">
                  {badge}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function DemoBanner({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex items-center gap-2 border-b border-warning/30 bg-warning-soft px-4 py-1.5 text-xs text-warning-soft-foreground sm:px-6">
      <FlaskConical className="size-3.5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 truncate">
        <span className="font-semibold">Demo mode.</span>{" "}
        <span className="hidden sm:inline">Sample data, saved in this browser. Features marked “Simulated” (partner replies, calls) are not real.</span>
        <span className="sm:hidden">Replies and calls are simulated.</span>
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="shrink-0 rounded-md px-2 py-0.5 font-semibold underline-offset-2 hover:underline">Demo tools</button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="text-xs text-muted-foreground">Trigger a simulated event</DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => simulateIncomingRequest()}>
            <UserPlus /> Incoming learning request
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => simulateIncomingCall(undefined, "video")}>
            <PhoneIncoming /> Incoming video call
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => simulateIncomingCall(undefined, "voice")}>
            <PhoneIncoming /> Incoming voice call
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={onReset}>
            <RotateCcw /> Reset demo data
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function GlobalSearch() {
  const router = useRouter();
  return (
    <form
      role="search"
      className="relative hidden max-w-sm flex-1 md:block"
      onSubmit={(e) => {
        e.preventDefault();
        const q = new FormData(e.currentTarget).get("q")?.toString().trim();
        router.push(q ? `/discover?q=${encodeURIComponent(q)}` : "/discover");
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        name="q"
        placeholder="Search people or topics…"
        aria-label="Search people or topics"
        className="h-9 w-full rounded-lg border bg-surface pr-3 pl-9 text-sm shadow-card transition-shadow outline-none placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
      />
    </form>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

function NotificationMenu() {
  const state = useDemo();
  const router = useRouter();
  const unread = state.notifications.filter((n) => !n.read).length;
  const recent = state.notifications.slice(0, 6);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground ring-2 ring-background">
              {unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <button className="text-xs font-medium text-primary hover:underline disabled:opacity-50" onClick={() => markAllNotificationsRead()} disabled={unread === 0}>
            Mark all read
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-1 scrollbar-thin">
          {recent.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>}
          {recent.map((n) => (
            <DropdownMenuItem
              key={n.id}
              className="items-start gap-3 px-3 py-2.5"
              onSelect={() => {
                markNotificationRead(n.id);
                if (n.link) router.push(n.link);
              }}
            >
              <NotificationGlyph type={n.type} />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-sm", !n.read && "font-semibold")}>{n.title}</p>
                <p className="truncate text-xs text-muted-foreground">{n.body}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{relativeTime(n.at)}</p>
              </div>
              {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
            </DropdownMenuItem>
          ))}
        </div>
        <div className="border-t p-1">
          <DropdownMenuItem className="justify-center text-sm font-medium" onSelect={() => router.push("/notifications")}>
            View all notifications
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu({ onReset, signedInAs, onSignOut }: { onReset: () => void; signedInAs: string; onSignOut: () => void }) {
  const state = useDemo();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="Account menu">
          <PersonAvatar name={state.me.name} hue={state.me.hue} size="sm" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <p className="truncate">{state.me.name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">Signed in as {signedInAs}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/profile")}>
          <UserRound /> Your profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/progress")}>
          <LineChart /> Progress
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => router.push("/settings")}>
          <Settings /> Settings
        </DropdownMenuItem>
        {state.me.role === "admin" && (
          <DropdownMenuItem onSelect={() => router.push("/admin")}>
            <Shield /> Administration
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onReset}>
          <RotateCcw /> Reset demo data
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={onSignOut}>
          <LogOut /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
