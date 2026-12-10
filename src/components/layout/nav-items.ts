import {
  Bell,
  CalendarCheck,
  Compass,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LibraryBig,
  LineChart,
  MessagesSquare,
  Settings,
  Shield,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "messages" | "requests" | "notifications" };

export const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/topics", label: "Topics", icon: LibraryBig },
  { href: "/requests", label: "Requests", icon: Inbox, badge: "requests" },
  { href: "/messages", label: "Messages", icon: MessagesSquare, badge: "messages" },
  { href: "/sessions", label: "Sessions", icon: CalendarCheck },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const SECONDARY_NAV: NavItem[] = [
  { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
  { href: "/help", label: "Help & support", icon: HelpCircle },
];

export const ADMIN_NAV: NavItem = { href: "/admin", label: "Administration", icon: Shield };

export const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/messages", label: "Messages", icon: MessagesSquare, badge: "messages" },
  { href: "/sessions", label: "Sessions", icon: CalendarCheck },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function isActivePath(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(href + "/");
}
