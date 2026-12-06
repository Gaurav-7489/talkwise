"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Send } from "lucide-react";
import { api, post } from "@/lib/api";
import { browserDb } from "@/lib/supabase/client";
import type { Message } from "@/lib/types";
import { Notice } from "./ui";
type Page = {
  messages: Message[];
  has_more: boolean;
  before: string | null;
  after: string | null;
};
export function Chat({
  conversationId,
  uid,
  peer,
  active,
}: {
  conversationId: string;
  uid: string;
  peer: string;
  active: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [connection, setConnection] = useState("Connecting…"),
    [draft, setDraft] = useState(""),
    [sending, setSending] = useState(false),
    [older, setOlder] = useState<string | null>(null),
    [hasMore, setHasMore] = useState(false),
    [loadingOlder, setLoadingOlder] = useState(false);
  const after = useRef<string | null>(null),
    list = useRef<HTMLDivElement>(null),
    autoScroll = useRef(true),
    pending = useRef<{ id: string; body: string } | null>(null),
    polling = useRef(false);
  const merge = useCallback(
    (incoming: Message[]) =>
      setMessages((previous) =>
        Array.from(
          new Map([...previous, ...incoming].map((m) => [m.id, m])).values(),
        ).sort(
          (a, b) =>
            a.created_at.localeCompare(b.created_at) ||
            a.id.localeCompare(b.id),
        ),
      ),
    [],
  );
  useEffect(() => {
    let alive = true;
    const db = browserDb();
    const abort = new AbortController();
    async function sync() {
      if (polling.current) return;
      polling.current = true;
      try {
        let more = true;
        let n = 0;
        while (more && n++ < 20 && alive) {
          const cursor = after.current;
          const page = await api<Page>(
            `messages?conversation_id=${conversationId}${cursor ? `&after=${cursor}` : ""}`,
            { signal: abort.signal },
          );
          if (!alive) break;
          merge(page.messages);
          if (!cursor) {
            setOlder(page.before);
            setHasMore(page.has_more);
          }
          if (page.after) after.current = page.after;
          more = Boolean(cursor && page.has_more);
          setError("");
        }
      } catch (e) {
        if (alive && !abort.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Messages could not be loaded.",
          );
      } finally {
        polling.current = false;
        if (alive) setLoading(false);
      }
    }
    const channel = db
      .channel(`messages-${conversationId}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          if (alive) merge([payload.new as Message]);
        },
      )
      .subscribe((status) => {
        if (!alive) return;
        setConnection(
          status === "SUBSCRIBED"
            ? "Live text connection"
            : status === "CHANNEL_ERROR" || status === "TIMED_OUT"
              ? "Reconnecting · checking for messages"
              : "Connecting…",
        );
        if (status === "SUBSCRIBED") void sync();
      });
    void sync();
    const timer = setInterval(sync, 8000);
    const focus = () => {
      void sync();
    };
    window.addEventListener("online", focus);
    window.addEventListener("focus", focus);
    return () => {
      alive = false;
      abort.abort();
      clearInterval(timer);
      window.removeEventListener("online", focus);
      window.removeEventListener("focus", focus);
      void db.removeChannel(channel);
    };
  }, [conversationId, merge]);
  useEffect(() => {
    if (autoScroll.current && list.current)
      list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);
  async function loadOlder() {
    if (!older) return;
    setLoadingOlder(true);
    autoScroll.current = false;
    try {
      const page = await api<Page>(
        `messages?conversation_id=${conversationId}&before=${older}`,
      );
      merge(page.messages);
      setOlder(page.before);
      setHasMore(page.has_more);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Couldn’t load earlier messages.",
      );
    } finally {
      setLoadingOlder(false);
    }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending || !active) return;
    if (!pending.current || pending.current.body !== body)
      pending.current = { id: crypto.randomUUID(), body };
    setSending(true);
    setError("");
    try {
      const r = await post<{ message: Message }>("messages", {
        ...pending.current,
        conversation_id: conversationId,
      });
      autoScroll.current = true;
      merge([r.message]);
      setDraft("");
      pending.current = null;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Message not sent. Your draft is still here; try again.",
      );
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="chat" aria-label={`Conversation with ${peer}`}>
      <div className="chat-header">
        <div>
          <h3>{peer}</h3>
          <p className="chat-status" role="status">
            {active ? connection : "Session completed · history is read-only"}
          </p>
        </div>
        <span className="pill green">Text</span>
      </div>
      {!active && (
        <div className="chat-note">
          This session has ended. You can still read your conversation.
        </div>
      )}
      {error && <Notice>{error}</Notice>}
      <div
        className="message-list"
        ref={list}
        onScroll={() => {
          const el = list.current;
          if (el)
            autoScroll.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 90;
        }}
        aria-label="Message history"
        aria-live="polite"
        aria-relevant="additions"
      >
        {hasMore && (
          <button
            className="btn ghost compact"
            onClick={loadOlder}
            disabled={loadingOlder}
          >
            {loadingOlder ? "Loading…" : "Load earlier messages"}
          </button>
        )}
        {loading && <p className="chat-empty">Loading your conversation…</p>}
        {!loading && !messages.length && (
          <div className="chat-empty">
            A good question is a good beginning.
            <br />
            Say hello and share what you’d like to understand.
          </div>
        )}
        {messages.map((m) => (
          <article
            className={`message ${m.sender_id === uid ? "mine" : ""}`}
            key={m.id}
            aria-label={m.sender_id === uid ? "You" : peer}
          >
            <div className="message-bubble">{m.body}</div>
            <time dateTime={m.created_at}>
              {m.sender_id === uid ? "You" : peer} ·{" "}
              {new Date(m.created_at).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
          </article>
        ))}
      </div>
      <form className="message-form" onSubmit={send}>
        <label htmlFor={`message-${conversationId}`} className="sr-only">
          Your message
        </label>
        <textarea
          id={`message-${conversationId}`}
          placeholder={
            active
              ? "Ask a question or share an idea…"
              : "This conversation is complete"
          }
          value={draft}
          disabled={!active || sending}
          maxLength={4000}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          className="btn"
          aria-label="Send message"
          disabled={!active || sending || !draft.trim()}
        >
          <Send size={19} />
          <span className="small">{sending ? "Sending…" : "Send"}</span>
        </button>
      </form>
    </section>
  );
}
