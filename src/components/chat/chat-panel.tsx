"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AlertCircle, ArrowDown, Check, CheckCheck, Loader2, RotateCw, Search, Send, X } from "lucide-react";
import { format, isSameDay, isToday, isYesterday } from "date-fns";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLive } from "@/components/providers/live-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  content: string;
  created_at: string;
  /** Client-only delivery state for messages this device is sending. */
  state?: "sending" | "failed";
};

type Person = { id: string | null; display_name: string; avatar_url: string | null };

const PAGE_SIZE = 30;
const noopSubscribe = () => () => {};
const MAX_LENGTH = 4000;

function dayLabel(d: Date) {
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEEE, d MMMM yyyy");
}

function sortMessages(list: ChatMessage[]) {
  return [...list].sort((a, b) => (a.created_at === b.created_at ? a.id.localeCompare(b.id) : a.created_at.localeCompare(b.created_at)));
}

export function ChatPanel({
  conversationId,
  me,
  other,
  initialMessages,
  initialHasMore,
  initialOtherLastReadAt,
  canMessage,
  disabledReason,
  className,
}: {
  conversationId: string;
  me: Person & { id: string };
  other: Person;
  initialMessages: ChatMessage[];
  initialHasMore: boolean;
  initialOtherLastReadAt: string | null;
  canMessage: boolean;
  disabledReason?: string;
  className?: string;
}) {
  const supabase = getSupabaseBrowserClient();
  const { refreshCounts } = useLive();
  // Times depend on the viewer's timezone, so they are only rendered on the client.
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => sortMessages(initialMessages));
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [otherLastReadAt, setOtherLastReadAt] = useState<string | null>(initialOtherLastReadAt);
  const [otherTyping, setOtherTyping] = useState(false);
  const [otherPresent, setOtherPresent] = useState(false);
  const [connected, setConnected] = useState(true);
  // Increments on every successful (re)subscription so missed messages are fetched.
  const [subscriptions, setSubscriptions] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ChatMessage[] | null>(null);
  const [searching, setSearching] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);
  const prependAnchor = useRef<number | null>(null);
  const stickToBottom = useRef(true);

  const markRead = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
    refreshCounts();
  }, [supabase, conversationId, refreshCounts]);

  const upsert = useCallback((incoming: ChatMessage) => {
    setMessages((cur) => {
      const i = cur.findIndex((m) => m.id === incoming.id);
      if (i === -1) return sortMessages([...cur, incoming]);
      const next = [...cur];
      next[i] = { ...incoming, state: undefined };
      return sortMessages(next);
    });
  }, []);

  // Realtime: new messages, read receipts, typing and presence.
  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (data.session?.access_token) await supabase.realtime.setAuth(data.session.access_token);

      channel = supabase
        .channel(`conversation:${conversationId}`, {
          config: { private: true, broadcast: { self: false }, presence: { key: me.id } },
        })
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          (payload) => {
            const m = payload.new as ChatMessage;
            upsert(m);
            if (m.sender_id !== me.id) {
              setOtherTyping(false);
              void markRead();
            }
          },
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "conversation_members", filter: `conversation_id=eq.${conversationId}` },
          (payload) => {
            const row = payload.new as { user_id: string; last_read_at: string };
            if (row.user_id !== me.id) setOtherLastReadAt(row.last_read_at);
          },
        )
        .on("broadcast", { event: "typing" }, (payload) => {
          const p = payload.payload as { user_id?: string; typing?: boolean };
          if (p.user_id === me.id) return;
          setOtherTyping(Boolean(p.typing));
          if (typingTimeout.current) clearTimeout(typingTimeout.current);
          if (p.typing) typingTimeout.current = setTimeout(() => setOtherTyping(false), 5000);
        })
        .on("presence", { event: "sync" }, () => {
          const state = channel?.presenceState() ?? {};
          setOtherPresent(Object.keys(state).some((k) => k !== me.id));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            setConnected(true);
            setSubscriptions((n) => n + 1);
            await channel?.track({ online_at: new Date().toISOString() });
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
            setConnected(false);
          }
        });
      channelRef.current = channel;
    })();

    return () => {
      cancelled = true;
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      channelRef.current = null;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [supabase, conversationId, me.id, upsert, markRead]);

  // Mark as read on open and whenever the tab becomes visible again.
  useEffect(() => {
    void markRead();
    const onVisible = () => void markRead();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markRead]);

  // Catch up on anything sent before the channel was ready or while it was disconnected.
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    if (subscriptions === 0) return;
    const newest = [...messagesRef.current].reverse().find((m) => !m.state);
    let ignore = false;
    let query = supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(100);
    if (newest) query = query.gte("created_at", newest.created_at);
    void query.then(({ data }) => {
      if (ignore) return;
      const fresh = (data ?? []) as ChatMessage[];
      fresh.forEach((m) => upsert(m));
      if (fresh.some((m) => m.sender_id !== me.id)) void markRead();
    });
    return () => {
      ignore = true;
    };
  }, [subscriptions, supabase, conversationId, upsert, markRead, me.id]);

  // Scroll management: keep the view pinned to the bottom unless the reader scrolled up,
  // and keep the reading position when older messages are prepended.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (prependAnchor.current !== null) {
      el.scrollTop = el.scrollHeight - prependAnchor.current;
      prependAnchor.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, otherTyping]);

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    stickToBottom.current = bottom;
    setAtBottom(bottom);
    if (el.scrollTop < 60 && hasMore && !loadingOlder) void loadOlder();
  }

  async function loadOlder() {
    const oldest = messages.find((m) => !m.state);
    if (!oldest) return;
    setLoadingOlder(true);
    const { data, error } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, created_at")
      .eq("conversation_id", conversationId)
      .lt("created_at", oldest.created_at)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);
    setLoadingOlder(false);
    if (error) return;
    const older = (data ?? []) as ChatMessage[];
    if (scrollRef.current) prependAnchor.current = scrollRef.current.scrollHeight - scrollRef.current.scrollTop;
    setHasMore(older.length === PAGE_SIZE);
    setMessages((cur) => sortMessages([...older.filter((o) => !cur.some((c) => c.id === o.id)), ...cur]));
  }

  async function deliver(message: ChatMessage) {
    const { error } = await supabase
      .from("messages")
      .insert({ id: message.id, conversation_id: conversationId, sender_id: me.id, content: message.content });
    // A unique violation means an earlier attempt actually succeeded.
    if (error && error.code !== "23505") {
      setMessages((cur) => cur.map((m) => (m.id === message.id ? { ...m, state: "failed" } : m)));
      return;
    }
    const { data } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, created_at")
      .eq("id", message.id)
      .maybeSingle();
    if (data) upsert(data as ChatMessage);
    else setMessages((cur) => cur.map((m) => (m.id === message.id ? { ...m, state: undefined } : m)));
  }

  function send() {
    const content = draft.trim();
    if (!content || !canMessage) return;
    if (content.length > MAX_LENGTH) return;
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      conversation_id: conversationId,
      sender_id: me.id,
      content,
      created_at: new Date().toISOString(),
      state: "sending",
    };
    stickToBottom.current = true;
    setMessages((cur) => [...cur, message]);
    setDraft("");
    sendTyping(false);
    void deliver(message);
  }

  function retry(id: string) {
    const m = messages.find((x) => x.id === id);
    if (!m) return;
    setMessages((cur) => cur.map((x) => (x.id === id ? { ...x, state: "sending" } : x)));
    void deliver(m);
  }

  function discard(id: string) {
    setMessages((cur) => cur.filter((x) => x.id !== id));
  }

  function sendTyping(typing: boolean) {
    const ch = channelRef.current;
    if (!ch) return;
    const now = Date.now();
    if (typing && now - lastTypingSent.current < 2500) return;
    lastTypingSent.current = typing ? now : 0;
    void ch.send({ type: "broadcast", event: "typing", payload: { user_id: me.id, typing } });
  }

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    const escaped = q.replace(/[%_\\]/g, (c) => `\\${c}`);
    const { data } = await supabase
      .from("messages")
      .select("id, conversation_id, sender_id, content, created_at")
      .eq("conversation_id", conversationId)
      .ilike("content", `%${escaped}%`)
      .order("created_at", { ascending: false })
      .limit(30);
    setSearching(false);
    setResults((data ?? []) as ChatMessage[]);
  }

  const lastOwnSeenId = useMemo(() => {
    if (!otherLastReadAt) return null;
    const own = messages.filter((m) => m.sender_id === me.id && !m.state && m.created_at <= otherLastReadAt);
    return own.at(-1)?.id ?? null;
  }, [messages, otherLastReadAt, me.id]);

  const remaining = MAX_LENGTH - draft.length;

  return (
    <section aria-label={`Conversation with ${other.display_name}`} className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2 text-xs text-muted-foreground">
        <span aria-live="polite">
          {!connected ? (
            <span className="inline-flex items-center gap-1 text-warning">
              <Loader2 className="size-3 animate-spin" /> Reconnecting…
            </span>
          ) : otherPresent ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" /> {other.display_name} is in this chat
            </span>
          ) : (
            "Messages are delivered instantly"
          )}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={searchOpen ? "Close search" : "Search messages"}
          aria-expanded={searchOpen}
          onClick={() => {
            setSearchOpen((v) => !v);
            setResults(null);
            setQuery("");
          }}
        >
          {searchOpen ? <X /> : <Search />}
        </Button>
      </div>

      {searchOpen && (
        <div className="border-b bg-muted/40 p-3">
          <form onSubmit={runSearch} className="flex gap-2" role="search">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search this conversation"
              aria-label="Search this conversation"
              className="h-9"
            />
            <Button type="submit" size="sm" disabled={query.trim().length < 2 || searching}>
              {searching ? <Loader2 className="animate-spin" /> : <Search />} Search
            </Button>
          </form>
          {results && (
            <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-sm">
              {results.length === 0 ? (
                <li className="text-muted-foreground">No messages match “{query}”.</li>
              ) : (
                results.map((r) => (
                  <li key={r.id} className="rounded-md bg-surface px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      {r.sender_id === me.id ? "You" : other.display_name} · {format(new Date(r.created_at), "d MMM, p")}
                    </p>
                    <p className="line-clamp-2 break-words">{r.content}</p>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-full overflow-y-auto px-4 py-4"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          tabIndex={0}
        >
          {hasMore && (
            <div className="mb-3 flex justify-center">
              <Button size="sm" variant="ghost" onClick={() => void loadOlder()} disabled={loadingOlder}>
                {loadingOlder ? <Loader2 className="animate-spin" /> : null} Load earlier messages
              </Button>
            </div>
          )}
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center text-sm text-muted-foreground">
              <UserAvatar name={other.display_name} src={other.avatar_url} className="mb-3 size-12" />
              <p className="font-medium text-foreground">Say hello to {other.display_name}</p>
              <p>Share what you would like to cover so you can make the most of the session.</p>
            </div>
          )}
          <ol className="space-y-1">
            {messages.map((m, i) => {
              const mine = m.sender_id === me.id;
              const prev = messages[i - 1];
              const d = new Date(m.created_at);
              const newDay = isClient && (!prev || !isSameDay(new Date(prev.created_at), d));
              const grouped = prev && !newDay && prev.sender_id === m.sender_id && d.getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
              return (
                <li key={m.id}>
                  {newDay && (
                    <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="h-px flex-1 bg-border" />
                      {dayLabel(d)}
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  )}
                  <div className={cn("flex", mine ? "justify-end" : "justify-start", !grouped && "mt-3")}>
                    <div className={cn("max-w-[80%] sm:max-w-[70%]", mine && "items-end text-right")}>
                      <div
                        className={cn(
                          "inline-block rounded-2xl px-3.5 py-2 text-left text-sm whitespace-pre-wrap break-words",
                          mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted text-foreground",
                          m.state === "failed" && "bg-destructive/10 text-foreground ring-1 ring-destructive/40",
                          m.state === "sending" && "opacity-70",
                        )}
                      >
                        {m.content}
                      </div>
                      <div className={cn("mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground", mine && "justify-end")}>
                        {m.state === "failed" ? (
                          <span className="inline-flex items-center gap-1 text-destructive">
                            <AlertCircle className="size-3" /> Not sent
                            <button type="button" className="ml-1 inline-flex items-center gap-0.5 font-medium underline" onClick={() => retry(m.id)}>
                              <RotateCw className="size-3" /> Retry
                            </button>
                            <button type="button" className="ml-1 font-medium underline" onClick={() => discard(m.id)}>
                              Discard
                            </button>
                          </span>
                        ) : (
                          <>
                            <time dateTime={m.created_at}>{isClient ? format(d, "p") : ""}</time>
                            {mine &&
                              (m.state === "sending" ? (
                                <Loader2 className="size-3 animate-spin" aria-label="Sending" />
                              ) : m.id === lastOwnSeenId ? (
                                <span className="inline-flex items-center gap-0.5 text-primary">
                                  <CheckCheck className="size-3.5" aria-hidden /> Seen
                                </span>
                              ) : otherLastReadAt && m.created_at <= otherLastReadAt ? (
                                <CheckCheck className="size-3.5 text-primary" aria-label="Seen" />
                              ) : (
                                <Check className="size-3.5" aria-label="Delivered" />
                              ))}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {otherTyping && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground" aria-live="polite">
              <span className="flex gap-0.5" aria-hidden>
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
              </span>
              {other.display_name} is typing
            </p>
          )}
        </div>
        {!atBottom && (
          <Button
            size="icon-sm"
            variant="outline"
            className="absolute right-4 bottom-3 rounded-full shadow-md"
            aria-label="Jump to latest message"
            onClick={() => {
              stickToBottom.current = true;
              scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
            }}
          >
            <ArrowDown />
          </Button>
        )}
      </div>

      <div className="border-t p-3">
        {canMessage ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2"
          >
            <div className="flex-1">
              <Textarea
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (e.target.value.trim()) sendTyping(true);
                }}
                onBlur={() => sendTyping(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={1}
                maxLength={MAX_LENGTH}
                placeholder={`Message ${other.display_name}`}
                aria-label="Message"
                className="max-h-40 min-h-10 resize-none"
              />
              {remaining < 300 && <p className="mt-1 text-right text-[11px] text-muted-foreground">{remaining} characters left</p>}
            </div>
            <Button type="submit" size="icon" aria-label="Send message" disabled={!draft.trim()}>
              <Send />
            </Button>
          </form>
        ) : (
          <p className="rounded-md bg-muted px-3 py-2 text-center text-sm text-muted-foreground">
            {disabledReason ?? "You can no longer send messages in this conversation."}
          </p>
        )}
      </div>
    </section>
  );
}
