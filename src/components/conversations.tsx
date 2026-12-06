"use client";
import { useState } from "react";
import Link from "next/link";
import { useResource, useLiveRefresh } from "./hooks";
import { useViewer } from "./app-shell";
import type { SessionSummary, Notification } from "@/lib/types";
import { Empty, Loading, Notice, PageTitle } from "./ui";
import { Chat } from "./chat";
import { formatDate, post } from "@/lib/api";
export function Conversations() {
  const { profile } = useViewer(),
    r = useResource<{ sessions: SessionSummary[] }>("sessions"),
    [selected, setSelected] = useState<string | null>(null);
  useLiveRefresh(["sessions"], r.reload);
  const current =
    r.data?.sessions.find((s) => s.id === selected) || r.data?.sessions[0];
  return (
    <>
      <PageTitle
        eyebrow="Keep the conversation going"
        title="Your conversations"
        description="Your learning sessions and the ideas you shared along the way."
      />
      {r.loading ? (
        <Loading />
      ) : r.error ? (
        <Notice>{r.error}</Notice>
      ) : current ? (
        <div className="conversation-grid">
          <nav
            className="conversation-list stack-sm"
            aria-label="Conversations"
          >
            {r.data?.sessions.map((s) => (
              <button
                key={s.id}
                className={`conversation-link ${current.id === s.id ? "active" : ""}`}
                style={{ textAlign: "left" }}
                onClick={() => setSelected(s.id)}
              >
                <h3>{s.peer?.full_name || "Learning partner"}</h3>
                <p>{s.topic}</p>
                <p>
                  {s.status} · {formatDate(s.started_at)}
                </p>
              </button>
            ))}
          </nav>
          <div className="stack-sm">
            {current.conversation_id && (
              <Chat
                key={current.conversation_id}
                conversationId={current.conversation_id}
                uid={profile.id}
                peer={current.peer?.full_name || "Learning partner"}
                active={current.status === "active"}
              />
            )}
            <Link href={`/app/rooms/${current.id}`} className="text-link">
              Open full learning room
            </Link>
          </div>
        </div>
      ) : (
        <Empty
          title="Your first conversation starts with a question"
          action={
            <Link className="btn" href="/app/discover">
              Find a helper
            </Link>
          }
        >
          Once a request is accepted or a match is found, your conversation will
          appear here.
        </Empty>
      )}
    </>
  );
}
export function Notifications() {
  const { profile } = useViewer(),
    r = useResource<{ notifications: Notification[] }>("notifications"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useLiveRefresh(["notifications"], r.reload, `user_id=eq.${profile.id}`);
  async function read() {
    setBusy(true);
    try {
      await post("notifications");
      r.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="A little update"
        title="Notifications"
        description="Requests, matches, and learning rooms that are ready for you."
        action={
          <button
            className="btn secondary"
            onClick={read}
            disabled={busy || !r.data?.notifications.some((n) => !n.read_at)}
          >
            Mark all as read
          </button>
        }
      />
      {error && <Notice>{error}</Notice>}
      {r.loading ? (
        <Loading />
      ) : r.error ? (
        <Notice>{r.error}</Notice>
      ) : r.data?.notifications.length ? (
        <section className="panel">
          {r.data.notifications.map((n) => (
            <div
              key={n.id}
              className={`notice-row ${!n.read_at ? "notification-unread" : ""}`}
            >
              <div>
                <h3>{n.title}</h3>
                <p>{n.body}</p>
                <time className="small muted">
                  {formatDate(n.created_at, true)}
                </time>
              </div>
              <Link href={n.href} className="btn ghost compact">
                View
              </Link>
            </div>
          ))}
        </section>
      ) : (
        <Empty title="You’re all caught up">
          New learning requests and matches will appear here.
        </Empty>
      )}
    </>
  );
}
