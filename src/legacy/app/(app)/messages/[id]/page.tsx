import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { loadConversation } from "@/lib/chat";
import { ChatPanel } from "@/components/chat/chat-panel";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SESSION_STATUS_LABEL } from "@/lib/constants";

export const metadata: Metadata = { title: "Conversation" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { profile, supabase } = await requireOnboardedUser();
  const convo = await loadConversation(supabase, id);
  if (!convo) notFound();
  const { info } = convo;
  const otherName = info.other_display_name ?? "Deleted member";

  return (
    <div className="-mx-4 -mt-6 flex h-[calc(100dvh-4rem-4.5rem)] flex-col bg-surface sm:-mx-6 lg:mx-0 lg:mt-0 lg:h-[calc(100dvh-4rem-4rem)] lg:rounded-lg lg:border">
      <div className="flex items-center gap-3 border-b px-3 py-2.5 sm:px-4">
        <Button asChild size="icon-sm" variant="ghost" aria-label="Back to messages">
          <Link href="/messages">
            <ArrowLeft />
          </Link>
        </Button>
        <UserAvatar name={otherName} src={info.other_avatar_url} online={info.other_is_online} className="size-9" />
        <div className="min-w-0 flex-1">
          {info.other_username ? (
            <Link href={`/u/${info.other_username}`} className="block truncate font-semibold hover:underline">
              {otherName}
            </Link>
          ) : (
            <p className="truncate font-semibold">{otherName}</p>
          )}
          <p className="truncate text-xs text-muted-foreground">
            {info.other_is_online ? "Online" : "Offline"}
            {info.topic_name ? ` · ${info.topic_name}` : ""}
          </p>
        </div>
        {info.session_id && (
          <div className="flex items-center gap-2">
            {info.session_status && (
              <Badge variant={info.session_status === "active" ? "success" : "secondary"} className="hidden sm:inline-flex">
                {SESSION_STATUS_LABEL[info.session_status]}
              </Badge>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={`/sessions/${info.session_id}`}>
                <CalendarCheck /> <span className="hidden sm:inline">Session</span>
              </Link>
            </Button>
          </div>
        )}
      </div>
      <ChatPanel
        className="flex-1"
        conversationId={id}
        me={{ id: profile.id, display_name: profile.display_name, avatar_url: profile.avatar_url }}
        other={{ id: info.other_user_id, display_name: otherName, avatar_url: info.other_avatar_url }}
        initialMessages={convo.messages}
        initialHasMore={convo.hasMore}
        initialOtherLastReadAt={info.other_last_read_at}
        canMessage={info.can_message}
        disabledReason={convo.disabledReason}
      />
    </div>
  );
}
