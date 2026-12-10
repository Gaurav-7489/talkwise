import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { LocalTime } from "@/components/shared/local-time";
import { Pagination } from "@/components/shared/pagination";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Audit log · Administration" };

const PAGE_SIZE = 30;
const ACTION_LABEL: Record<string, string> = {
  suspend_user: "Suspended member",
  reactivate_user: "Reactivated member",
  review_report: "Reviewing report",
  resolve_report: "Resolved report",
  dismiss_report: "Dismissed report",
  create_topic: "Created topic",
  update_topic: "Updated topic",
  activate_topic: "Activated topic",
  deactivate_topic: "Deactivated topic",
};

export default async function AdminLogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const { data: logs, error } = await supabase.rpc("admin_list_moderation_logs", { p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE });
  const total = Number(logs?.[0]?.total_count ?? 0);

  return (
    <div>
      <PageHeader title="Audit log" description="Every administrative action, newest first. Entries cannot be edited or deleted from the app." />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          The audit log could not be loaded.
        </p>
      ) : (logs ?? []).length === 0 ? (
        <EmptyState icon={ScrollText} title="No administrative actions yet" />
      ) : (
        <>
          <ol className="divide-y rounded-lg border bg-surface">
            {(logs ?? []).map((l) => {
              const meta = (l.metadata ?? {}) as Record<string, unknown>;
              return (
                <li key={l.id} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p>
                      <Badge variant="secondary" className="mr-2">
                        {ACTION_LABEL[l.action] ?? l.action}
                      </Badge>
                      <span className="font-medium">@{l.admin_username ?? "deleted"}</span>
                      {l.target_username && (
                        <>
                          {" "}
                          → <span className="font-medium">@{l.target_username}</span>
                        </>
                      )}
                      {typeof meta.name === "string" && <span className="text-muted-foreground"> · {meta.name}</span>}
                      {typeof meta.status === "string" && <span className="text-muted-foreground"> · {meta.status}</span>}
                    </p>
                    {l.reason && <p className="text-xs break-words text-muted-foreground">{l.reason}</p>}
                  </div>
                  <LocalTime iso={l.created_at} mode="datetime" className="shrink-0 text-xs text-muted-foreground" />
                </li>
              );
            })}
          </ol>
          <Pagination basePath="/admin/logs" params={{}} page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </div>
  );
}
