import type { Metadata } from "next";
import { Search, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LocalTime } from "@/components/shared/local-time";
import { Pagination } from "@/components/shared/pagination";
import { UserStatusButton } from "@/components/admin/admin-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Users · Administration" };

const PAGE_SIZE = 25;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 40) : "";
  const status = sp.status === "active" || sp.status === "suspended" ? sp.status : "";
  const page = Math.max(1, Number(sp.page) || 1);

  const { data: users, error } = await supabase.rpc("admin_list_users", {
    p_search: q || undefined,
    p_status: status || undefined,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  const total = Number(users?.[0]?.total_count ?? 0);

  return (
    <div>
      <PageHeader title="Users" description="Search members and suspend or reactivate accounts. Every change is logged." />
      <form role="search" className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder="Username or display name" aria-label="Search users" className="max-w-xs" />
        <select
          name="status"
          defaultValue={status}
          aria-label="Account status"
          className="h-9 rounded-md border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <Button type="submit" variant="outline">
          <Search /> Search
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Users could not be loaded.
        </p>
      ) : (users ?? []).length === 0 ? (
        <EmptyState icon={Users} title="No members found" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border bg-surface">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Member</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Sessions</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Reports</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Joined</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Last active</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(users ?? []).map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {u.display_name} {u.role === "admin" && <Badge className="ml-1">Admin</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        @{u.username}
                        {!u.onboarding_completed && " · onboarding incomplete"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.account_status === "active" ? "success" : "destructive"}>{u.account_status === "active" ? "Active" : "Suspended"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{u.completed_sessions}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{Number(u.reports_against) > 0 ? <span className="font-medium text-destructive">{u.reports_against}</span> : 0}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      <LocalTime iso={u.created_at} mode="date" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{u.last_seen_at ? <LocalTime iso={u.last_seen_at} mode="relative" /> : "Never"}</td>
                    <td className="px-4 py-3 text-right">
                      <UserStatusButton userId={u.id} username={u.username} status={u.account_status} isSelf={u.id === profile.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination basePath="/admin/users" params={{ q, status }} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </div>
  );
}
