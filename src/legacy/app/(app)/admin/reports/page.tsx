import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LocalTime } from "@/components/shared/local-time";
import { Pagination } from "@/components/shared/pagination";
import { ReportReviewButton, UserStatusButton } from "@/components/admin/admin-actions";
import { Badge } from "@/components/ui/badge";
import { REPORT_REASONS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports · Administration" };

const PAGE_SIZE = 20;
const FILTERS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "reviewing", label: "Reviewing" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];
const STATUS_VARIANT: Record<string, "destructive" | "warning" | "success" | "secondary"> = {
  open: "destructive",
  reviewing: "warning",
  resolved: "success",
  dismissed: "secondary",
};
const reasonLabel = (r: string) => REPORT_REASONS.find((x) => x.value === r)?.label ?? r;

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = FILTERS.some((f) => f.value === sp.status) ? String(sp.status) : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const { data: reports, error } = await supabase.rpc("admin_list_reports", {
    p_status: status || undefined,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  const total = Number(reports?.[0]?.total_count ?? 0);

  return (
    <div>
      <PageHeader title="Reports" description="Reports filed by members. Open reports are listed first." />
      <nav aria-label="Report status" className="mb-5 inline-flex flex-wrap rounded-lg bg-muted p-1">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/admin/reports?status=${f.value}` : "/admin/reports"}
            aria-current={status === f.value ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-md px-3 text-sm font-medium",
              status === f.value ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Reports could not be loaded.
        </p>
      ) : (reports ?? []).length === 0 ? (
        <EmptyState icon={Flag} title="No reports" description="Reports from members appear here." />
      ) : (
        <>
          <ul className="space-y-3">
            {(reports ?? []).map((r) => (
              <li key={r.id} className="rounded-lg border bg-surface p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_VARIANT[r.status] ?? "secondary"} className="capitalize">
                        {r.status}
                      </Badge>
                      <span className="font-medium">{reasonLabel(r.reason)}</span>
                      <LocalTime iso={r.created_at} mode="datetime" className="text-xs text-muted-foreground" />
                    </div>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Reported:</span>{" "}
                      {r.reported_username ? (
                        <>
                          <span className="font-medium">{r.reported_display_name}</span> <span className="text-muted-foreground">@{r.reported_username}</span>
                          {r.reported_account_status === "suspended" && <Badge variant="destructive" className="ml-2">Suspended</Badge>}
                        </>
                      ) : (
                        "Deleted member"
                      )}
                      <span className="text-muted-foreground"> · by </span>
                      {r.reporter_username ? `@${r.reporter_username}` : "a deleted member"}
                    </p>
                    {r.description && <p className="text-sm whitespace-pre-wrap text-muted-foreground">“{r.description}”</p>}
                    {r.resolution_note && (
                      <p className="text-xs text-muted-foreground">
                        Note by @{r.reviewed_by_username}: {r.resolution_note}
                      </p>
                    )}
                    {(r.session_id || r.conversation_id) && (
                      <p className="text-xs text-muted-foreground">Context: {r.session_id ? "from a session" : "from a conversation"}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {r.reported_user_id === profile.id || r.reporter_id === profile.id ? (
                      <p className="max-w-40 text-xs text-muted-foreground">Another administrator must review this report.</p>
                    ) : (
                      <ReportReviewButton reportId={r.id} current={r.status} />
                    )}
                    {r.reported_user_id && r.reported_username && (
                      <UserStatusButton
                        userId={r.reported_user_id}
                        username={r.reported_username}
                        status={r.reported_account_status}
                        isSelf={r.reported_user_id === profile.id}
                      />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination basePath="/admin/reports" params={{ status }} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </div>
  );
}
