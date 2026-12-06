"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Users } from "lucide-react";
import { api, post } from "@/lib/api";
import type { Intent, Mode, QueueEntry, Topic } from "@/lib/types";
import { useViewer } from "./app-shell";
import { useLiveRefresh, useResource } from "./hooks";
import { PageTitle, Notice, Loading } from "./ui";
export function Matching() {
  const { profile } = useViewer(),
    router = useRouter(),
    topics = useResource<{ topics: Topic[] }>("topics"),
    r = useResource<{ entry: QueueEntry | null }>("queue");
  const [topic, setTopic] = useState(profile.preferred_topics[0] || ""),
    [intent, setIntent] = useState<Intent>("learner"),
    [mode, setMode] = useState<Mode>(profile.modes[0]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useLiveRefresh(["match_queue"], r.reload, `user_id=eq.${profile.id}`);
  const entry = r.data?.entry,
    waiting = entry?.status === "waiting";
  useEffect(() => {
    if (entry?.status === "matched" && entry.session_id)
      router.replace(`/app/rooms/${entry.session_id}`);
  }, [entry, router]);
  async function join(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await post<{ entry: QueueEntry }>("queue", {
        topic_id: topic,
        intent,
        mode,
      });
      r.reload();
      if (result.entry.session_id)
        router.push(`/app/rooms/${result.entry.session_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function cancel() {
    setBusy(true);
    try {
      await api("queue", { method: "DELETE" });
      r.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="Two minds. One topic."
        title="Find a little clarity, together."
        description="Match with someone available for your topic, intent, and communication mode."
      />
      <div className="queue-layout">
        <form onSubmit={join} className="panel stack">
          <h2 style={{ fontSize: "1.45rem" }}>What brings you here?</h2>
          {topics.loading ? (
            <Loading />
          ) : (
            <>
              <div>
                <label htmlFor="match-topic">Pick a topic</label>
                <select
                  id="match-topic"
                  required
                  disabled={waiting}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option value="">Choose a topic</option>
                  {topics.data?.topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="match-intent">Today, I’d like to…</label>
                <select
                  id="match-intent"
                  value={intent}
                  disabled={waiting}
                  onChange={(e) => setIntent(e.target.value as Intent)}
                >
                  <option value="learner">Learn something</option>
                  <option value="helper">Help someone understand</option>
                </select>
              </div>
              <div>
                <label htmlFor="match-mode">Let’s connect through</label>
                <select
                  id="match-mode"
                  value={mode}
                  disabled={waiting}
                  onChange={(e) => setMode(e.target.value as Mode)}
                >
                  {profile.modes.map((m) => (
                    <option key={m} value={m}>
                      {m[0].toUpperCase() + m.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="form-help">
                Helpers need the selected topic in their expertise. Both
                participants must enable availability and the selected mode in
                Settings.
              </p>
              {!waiting && (
                <button className="btn" disabled={busy}>
                  {busy ? "Finding a partner…" : "Join the matching queue"}
                </button>
              )}
            </>
          )}
          {(error || r.error || topics.error) && (
            <Notice>{error || r.error || topics.error}</Notice>
          )}
        </form>
        <section className="queue-stage">
          <div>
            <div className={`queue-orbit ${waiting ? "searching" : ""}`}>
              <Users />
            </div>
            <h2>
              {waiting
                ? "Making room for a match."
                : entry?.status === "expired"
                  ? "Your queue entry expired."
                  : "A different perspective awaits."}
            </h2>
            <p>
              {waiting
                ? `You’re queued for ${topics.data?.topics.find((t) => t.id === entry.topic_id)?.name || entry.topic_id} as a ${entry.intent}, using ${entry.mode}. Keep this page open; your room appears when a compatible partner joins.`
                : entry?.status === "expired"
                  ? "Queue entries last 20 minutes. Join again when you’re ready."
                  : "Choose a topic, tell us whether you want to learn or help, and we’ll connect compatible participants."}
            </p>
            {waiting ? (
              <button className="btn light" onClick={cancel} disabled={busy}>
                Leave queue
              </button>
            ) : (
              <Link className="btn light" href="/app/discover">
                Explore helpers instead
              </Link>
            )}
          </div>
        </section>
      </div>
      <p className="muted small" style={{ marginTop: 22 }}>
        Matches depend on who is available. You can leave the queue at any time.
        Voice and video require LiveKit configuration.
      </p>
    </>
  );
}
