"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Users,
  Inbox,
  MessagesSquare,
  BookOpen,
  Bell,
  Settings,
  LogOut,
} from "lucide-react";
import { Logo, Avatar, Notice } from "./ui";
import { post } from "@/lib/api";
import type { Profile } from "@/lib/types";
const ViewerContext = createContext<{ profile: Profile; email: string }>(
  {} as { profile: Profile; email: string },
);
export const useViewer = () => useContext(ViewerContext);
const nav = [
  { href: "/app", label: "Overview", Icon: LayoutDashboard },
  { href: "/app/discover", label: "Find helpers", Icon: Search },
  { href: "/app/match", label: "Match queue", Icon: Users },
  { href: "/app/requests", label: "Requests", Icon: Inbox },
  { href: "/app/messages", label: "Conversations", Icon: MessagesSquare },
  { href: "/app/sessions", label: "Sessions", Icon: BookOpen },
  { href: "/app/notifications", label: "Notifications", Icon: Bell },
  { href: "/app/settings", label: "Settings", Icon: Settings },
];
export function AppShell({
  profile,
  email,
  children,
}: {
  profile: Profile;
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function logout() {
    setBusy(true);
    try {
      await post("auth/logout");
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <ViewerContext.Provider value={{ profile, email }}>
      <div className="app-frame">
        <aside className="sidebar">
          <Logo />
          <nav aria-label="Workspace">
            {nav.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className={`nav-item ${pathname === href || (href !== "/app" && pathname.startsWith(href + "/")) ? "active" : ""}`}
                aria-current={pathname === href ? "page" : undefined}
              >
                <Icon size={20} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-footer">
            <div className="sidebar-tip">
              <strong>A question is a good start.</strong>You can be a learner
              and a helper. There’s room for both.
            </div>
            <button onClick={logout} disabled={busy} className="btn ghost wide">
              <LogOut size={17} />
              {busy ? "Signing out…" : "Log out"}
            </button>
          </div>
        </aside>
        <header className="app-topbar">
          <p>A little clarity goes a long way.</p>
          <div className="mobile-brand">
            <Logo />
          </div>
          <div className="topbar-actions">
            <Link
              className="icon-link"
              href="/app/notifications"
              aria-label="Notifications"
            >
              <Bell size={19} />
            </Link>
            <Link href="/app/settings" className="row">
              <Avatar name={profile.full_name} />
              <span className="small">{profile.full_name.split(" ")[0]}</span>
            </Link>
          </div>
        </header>
        <main id="main" className="app-main">
          {error && <Notice>{error}</Notice>}
          {children}
        </main>
      </div>
    </ViewerContext.Provider>
  );
}
