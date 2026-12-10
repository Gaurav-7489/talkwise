import type { Metadata } from "next";
import Link from "next/link";
import { MessagesSquare, Search } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { LocalTime } from "@/components/shared/local-time";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SESSION_STATUS_LABEL } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireOnboardedUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const { data: conversations, error } = await supabase.rpc("list_conversations", { p_search: q || undefined });

  return (
    <div>
      <LiveRefresh />
      <PageHeader title="Messages" description="Conversations with your learning partners. A conversation opens when a request is accepted." />

      <form role="search" className="mb-4 flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="Search by name or topic" aria-label="Search conversations" />
        <Button type="submit" variant="outline">
          <Search /> Search
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Conversations could not be loaded. Refresh the page to try again.
        </p>
      ) : (conversations ?? []).length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title={q ? "No conversations match your search" : "No conversations yet"}
          description={q ? "Try another name or topic." : "When a helper accepts your request, or you accept one, you can chat here."}
          action={
            q ? undefined : (
              <Button asChild>
                <Link href="/discover">Find a helper</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-surface">
          {(conversations ?? []).map((c) => {
            const unread = Number(c.unread_count) > 0;
            const preview = c.last_message
              ? `${c.last_message_sender_id === profile.id ? "You: " : ""}${c.last_message}`
              : "No messages yet";
            return (
              <li key={c.conversation_id}>
                <Link
                  href={`/messages/${c.conversation_id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                >
                  <UserAvatar name={c.other_display_name ?? "Deleted member"} src={c.other_avatar_url} online={c.other_is_online} className="size-11" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={cn("truncate", unread ? "font-semibold" : "font-medium")}>{c.other_display_name ?? "Deleted member"}</p>
                      {c.topic_name && <span className="hidden truncate text-xs text-muted-foreground sm:inline">· {c.topic_name}</span>}
                      {c.session_status === "active" && <Badge variant="success">{SESSION_STATUS_LABEL.active}</Badge>}
                    </div>
                    <p className={cn("truncate text-sm", unread ? "text-foreground" : "text-muted-foreground")}>{preview}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <LocalTime iso={c.last_message_at} mode="relative" className="text-xs text-muted-foreground" />
                    {unread && (
                      <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 text-primary-foreground">
                        <span className="sr-only">Unread messages: </span>
                        {c.unread_count}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
