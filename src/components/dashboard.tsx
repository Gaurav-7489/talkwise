"use client";
import Link from "next/link";
import { BookOpen, Users, Inbox, MessagesSquare } from "lucide-react";
import { useViewer } from "./app-shell";
import { useResource, useLiveRefresh } from "./hooks";
import { PageTitle, Loading, Notice, Empty, Status, Enter } from "./ui";
import type {
  LearningSession,
  LearningRequest,
  Topic,
  SessionSummary,
} from "@/lib/types";
import { formatDate } from "@/lib/api";
type Data = {
  sessions: LearningSession[];
  pending: LearningRequest[];
  conversationCount: number;
  helperCount: number;
  preferred_topics: string[];
};
export function Dashboard() {
  const { profile } = useViewer(),
    r = useResource<Data>("dashboard"),
    topics = useResource<{ topics: Topic[] }>("topics"),
    sessions = useResource<{ sessions: SessionSummary[] }>("sessions");
  useLiveRefresh(["learning_requests", "sessions"], r.reload);
  if (r.loading) return <Loading />;
  if (r.error || !r.data)
    return <Notice>{r.error || "Couldn’t load your workspace."}</Notice>;
  const d = r.data;
  const completed = d.sessions.filter((s) => s.status === "completed").length;
  const recommended =
    topics.data?.topics.filter((t) => d.preferred_topics.includes(t.id)) || [];
  return (
    <Enter className="stack">
      <PageTitle
        eyebrow="Your learning space"
        title={`Hello, ${profile.full_name.split(" ")[0]}.`}
        description="A question, an explanation, a new way of seeing things."
        action={
          <Link className="btn secondary" href="/app/settings">
            Your profile
          </Link>
        }
      />
      <div className="dashboard-welcome">
        <section className="panel dark">
          <span
            className="pill"
            style={{ background: "#28573f", color: "var(--lime)", border: 0 }}
          >
            Keep your curiosity going
          </span>
          <h2>What’s on your mind?</h2>
          <p className="muted">
            Find someone who can help you work through it.
            <br />
            Your next breakthrough could start with a conversation.
          </p>
          <Link href="/app/discover" className="btn light">
            Explore helpers
          </Link>
        </section>
        <section className="panel quick-match">
          <Users size={28} />
          <h3>
            A topic. A partner.
            <br />A fresh perspective.
          </h3>
          <p>
            Join the queue to connect with someone who wants to learn or help on
            the same topic.
          </p>
          <Link href="/app/match" className="btn secondary">
            Find a match
          </Link>
        </section>
      </div>
      <div className="stats">
        <div className="stat">
          <div>
            <strong>{completed}</strong>
            <span>Completed sessions</span>
          </div>
          <BookOpen size={23} />
        </div>
        <div className="stat">
          <div>
            <strong>{d.pending.length}</strong>
            <span>Pending requests</span>
          </div>
          <Inbox size={23} />
        </div>
        <div className="stat">
          <div>
            <strong>{d.helperCount}</strong>
            <span>Available helpers</span>
          </div>
          <Users size={23} />
        </div>
      </div>
      <div className="grid2">
        <section className="panel">
          <div className="section-row">
            <h2>Your learning sessions</h2>
            <Link href="/app/sessions" className="text-link">
              View all
            </Link>
          </div>
          {sessions.error && <Notice>{sessions.error}</Notice>}
          {sessions.data?.sessions.length ? (
            sessions.data.sessions.slice(0, 4).map((s) => (
              <div className="list-row" key={s.id}>
                <div>
                  <Link href={`/app/rooms/${s.id}`}>
                    <h3>{s.topic}</h3>
                  </Link>
                  <p>
                    {s.peer?.full_name || "Learning partner"} · {s.mode} ·{" "}
                    {formatDate(s.started_at)}
                  </p>
                </div>
                <Status value={s.status} />
              </div>
            ))
          ) : (
            <Empty title="Your first session is ahead">
              Find a helper or join the matching queue to start learning
              together.
            </Empty>
          )}
        </section>
        <section className="panel">
          <div className="section-row">
            <h2>Topics for you</h2>
            <Link href="/app/discover" className="text-link">
              Explore
            </Link>
          </div>
          <div className="topic-browser">
            {recommended.map((t) => (
              <Link key={t.id} href={`/app/discover?topic=${t.id}`}>
                {t.name}
                <small>{t.category}</small>
              </Link>
            ))}
          </div>
          <div className="list-row" style={{ marginTop: 18 }}>
            <div className="row">
              <MessagesSquare size={21} />
              <div>
                <h3>Pick up a conversation</h3>
                <p>Your sessions keep their text history.</p>
              </div>
            </div>
            <Link className="btn ghost compact" href="/app/messages">
              Open
            </Link>
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="section-row">
          <h2>Requests that need a moment</h2>
          <Link href="/app/requests" className="text-link">
            Manage requests
          </Link>
        </div>
        {d.pending.length ? (
          d.pending.slice(0, 3).map((q) => (
            <div className="list-row" key={q.id}>
              <div>
                <h3>{q.topic}</h3>
                <p>
                  {q.helper_id === profile.id
                    ? "Incoming learning request"
                    : "Waiting for your helper"}{" "}
                  · {q.mode}
                </p>
              </div>
              <Status value={q.status} />
            </div>
          ))
        ) : (
          <p className="muted small">
            You’re all caught up. New requests will appear here.
          </p>
        )}
      </section>
    </Enter>
  );
}
