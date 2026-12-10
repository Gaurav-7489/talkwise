"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/topics", label: "Topics" },
  { href: "/admin/logs", label: "Audit log" },
];

export function AdminNav({ openReports }: { openReports: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="mb-6 overflow-x-auto border-b">
      <ul className="flex min-w-max gap-1">
        {ITEMS.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium",
                  active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                {item.href === "/admin/reports" && openReports > 0 && (
                  <span className="rounded-full bg-destructive px-1.5 text-[11px] leading-5 text-white">{openReports}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
