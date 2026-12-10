"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MessagesSquare, Pin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { ChatThread } from "@/components/demo/chat-thread";
import { EmptyState } from "@/components/shared/empty-state";
import { useDemo, useEphemeral } from "@/lib/demo/store";
import { findPerson, lastMessage, sortedConversations } from "@/lib/demo/selectors";
import { cn } from "@/lib/utils";
import { format, isToday } from "date-fns";

/** Two-pane inbox on desktop; list or thread on mobile. */
export function MessagesLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inThread = pathname.startsWith("/messages/");
  return (
    <div
      className={cn(
        "grid grid-cols-1 overflow-hidden bg-surface sm:rounded-2xl sm:border sm:shadow-card lg:h-[calc(100dvh-8.5rem)] lg:grid-cols-[20rem_1fr]",
        inThread ? "h-[calc(100dvh-5.9rem)] sm:h-[calc(100dvh-8.5rem)]" : "h-[calc(100dvh-9.5rem)] sm:h-[calc(100dvh-12rem)]",
      )}
    >
      <aside className={cn("min-h-0 min-w-0 flex-col border-r", inThread ? "hidden lg:flex" : "flex")}>
        <ConversationList />
      </aside>
      <section className={cn("min-h-0 min-w-0", inThread ? "flex flex-col" : "hidden lg:flex lg:flex-col")}>{children}</section>
    </div>
  );
}

function ConversationList() {
  const state = useDemo();
  const { typing } = useEphemeral();
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = sortedConversations(state).filter((c) => {
    if (!needle) return true;
    const p = findPerson(state, c.partnerId);
    return `${p?.name ?? ""} ${c.messages.map((m) => m.body).join(" ")}`.toLowerCase().includes(needle);
  });
  const unread = state.conversations.reduce((n, c) => n + c.unread, 0);

  return (
    <>
      <div className="border-b p-4">
        <div className="flex items-baseline justify-between">
          <h1 className="text-lg font-semibold">Messages</h1>
          {unread > 0 && <span className="text-xs font-medium text-primary">{unread} unread</span>}
        </div>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="h-9 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/10"
          />
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto p-2 scrollbar-thin">
        {list.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No conversations found.</li>}
        {list.map((c) => {
          const p = findPerson(state, c.partnerId);
          if (!p) return null;
          const last = lastMessage(c);
          const active = pathname === `/messages/${c.id}`;
          const d = last ? new Date(last.at) : null;
          return (
            <li key={c.id}>
              <Link
                href={`/messages/${c.id}`}
                aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors", active ? "bg-primary-soft" : "hover:bg-accent/70")}
              >
                <PersonAvatar name={p.name} hue={p.hue} size="md" status={presenceOf(p)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={cn("flex min-w-0 items-center gap-1 truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>
                      <span className="truncate">{p.name}</span>
                      {c.pinned && <Pin className="size-3 shrink-0 text-muted-foreground" aria-label="Pinned" />}
                    </p>
                    <span className="shrink-0 text-[11px] text-muted-foreground">{d ? (isToday(d) ? format(d, "p") : format(d, "d MMM")) : ""}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className={cn("flex-1 truncate text-[13px]", typing[c.id] ? "text-primary" : c.unread ? "text-foreground" : "text-muted-foreground")}>
                      {typing[c.id] ? "typing…" : `${last?.from === "me" ? "You: " : ""}${last?.body ?? "Say hello 👋"}`}
                    </p>
                    {c.unread > 0 && <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">{c.unread}</span>}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function NoConversationSelected() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <EmptyState
        icon={MessagesSquare}
        title="Pick a conversation"
        description="Choose someone on the left, or start a new conversation from Discover."
        className="border-0"
        action={
          <Button asChild variant="outline">
            <Link href="/discover">Find people</Link>
          </Button>
        }
      />
    </div>
  );
}

export function ThreadView({ id }: { id: string }) {
  const state = useDemo();
  if (!state.conversations.some((c) => c.id === id)) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <EmptyState
          icon={MessagesSquare}
          title="Conversation not found"
          description="It may have been removed when the demo data was reset."
          className="border-0"
          action={
            <Button asChild variant="outline">
              <Link href="/messages">Back to messages</Link>
            </Button>
          }
        />
      </div>
    );
  }
  return <ChatThread conversationId={id} />;
}
