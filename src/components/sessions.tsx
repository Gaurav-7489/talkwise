"use client";
import { useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Star, ShieldCheck } from "lucide-react";
import { useResource, useLiveRefresh } from "./hooks";
import { useViewer } from "./app-shell";
import { Empty, Loading, Notice, PageTitle, Status, Modal } from "./ui";
import { formatDate, post } from "@/lib/api";
import type {
  SessionSummary,
  LearningSession,
  Conversation,
  Profile,
  Feedback,
} from "@/lib/types";
import { Chat } from "./chat";
const MediaRoom = dynamic(() => import("./media-room"), {
  ssr: false,
  loading: () => <Loading label="Preparing call controls…" />,
});
export function Sessions() {
  const r = useResource<{ sessions: SessionSummary[] }>("sessions");
  useLiveRefresh(["sessions"], r.reload);
  return (
    <>
      <PageTitle
        eyebrow="Every conversation counts"
        title="Your learning sessions"
        description="Pick up where you left off, or reflect on what you learned."
      />
      {r.loading ? (
        <Loading />
      ) : r.error ? (
        <Notice>{r.error}</Notice>
      ) : r.data?.sessions.length ? (
        <section className="panel">
          {r.data.sessions.map((s) => (
            <div className="list-row" key={s.id}>
              <div>
                <h3>{s.topic}</h3>
                <p>
                  {s.peer?.full_name || "Learning partner"} · {s.mode} ·{" "}
                  {formatDate(s.started_at, true)}
                </p>
              </div>
              <div className="row wrap">
                <Status value={s.status} />
                <Link
                  className="btn secondary compact"
                  href={`/app/rooms/${s.id}`}
                >
                  {s.status === "active" ? "Enter room" : "View session"}
                </Link>
              </div>
            </div>
          ))}
        </section>
      ) : (
        <Empty
          title="Let’s start a conversation"
          action={
            <Link className="btn" href="/app/discover">
              Find a helper
            </Link>
          }
        >
          Your active and completed learning sessions will appear here.
        </Empty>
      )}
    </>
  );
}
type RoomData = {
  session: LearningSession;
  conversation: Conversation;
  people: Record<string, Profile>;
  feedback: Feedback | null;
};
export function LearningRoom({ id }: { id: string }) {
  const { profile } = useViewer(),
    r = useResource<RoomData>(`sessions/${id}`),
    [dialog, setDialog] = useState<"finish" | "block" | "report" | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  useLiveRefresh(["sessions"], r.reload, `id=eq.${id}`);
  if (r.loading) return <Loading />;
  if (r.error || !r.data)
    return <Notice>{r.error || "This session could not be found."}</Notice>;
  const { session, conversation, people, feedback } = r.data;
  const peerId =
    session.learner_id === profile.id ? session.helper_id : session.learner_id;
  const peer = people[peerId]?.full_name || "Learning partner";
  async function action() {
    setError("");
    setBusy(true);
    try {
      if (dialog === "finish") await post(`sessions/${id}/finish`);
      if (dialog === "block") await post("blocks", { user_id: peerId });
      setDialog(null);
      setSuccess(
        dialog === "block"
          ? "Participant blocked. Your shared sessions have been closed."
          : "Session complete. Thank you for learning together.",
      );
      r.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function report(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await post("reports", {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        session_id: id,
      });
      setDialog(null);
      setSuccess(
        "Your report has been saved for the project administrator to review.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <PageTitle
        eyebrow={`${session.mode} learning room`}
        title={session.topic}
        description={`Learning with ${peer} · started ${formatDate(session.started_at, true)}`}
        action={<Status value={session.status} />}
      />
      {error && <Notice>{error}</Notice>}
      {success && <Notice kind="success">{success}</Notice>}
      {session.status === "active" && session.mode !== "text" && (
        <MediaRoom id={id} mode={session.mode} />
      )}
      <div className="room-grid">
        <Chat
          key={conversation.id}
          conversationId={conversation.id}
          uid={profile.id}
          peer={peer}
          active={session.status === "active"}
        />
        <aside className="room-sidebar stack">
          <section className="panel">
            <h3>Your learning room</h3>
            <p>
              You’re here as a{" "}
              {session.learner_id === profile.id ? "learner" : "helper"}. Keep
              the conversation focused on your topic.
            </p>
            {session.status === "active" ? (
              <button
                className="btn secondary wide"
                onClick={() => setDialog("finish")}
              >
                Complete session
              </button>
            ) : (
              <span className="pill gray">
                Completed{" "}
                {session.ended_at && formatDate(session.ended_at, true)}
              </span>
            )}
          </section>
          <section className="panel">
            <ShieldCheck
              size={22}
              style={{ color: "var(--green)", marginBottom: 12 }}
            />
            <h3>Your comfort matters</h3>
            <p>
              Leave whenever you need to. Blocking closes your shared active
              sessions and prevents future contact.
            </p>
            <div className="stack-sm">
              <button
                className="btn secondary compact"
                onClick={() => setDialog("report")}
              >
                Report a concern
              </button>
              <button
                className="btn danger compact"
                onClick={() => setDialog("block")}
              >
                Block participant
              </button>
            </div>
          </section>
        </aside>
      </div>
      {session.status === "completed" && (
        <FeedbackForm id={id} previous={feedback} />
      )}
      <Link className="text-link" href="/app/sessions">
        All your sessions
      </Link>
      {dialog && (
        <Modal
          title={
            dialog === "finish"
              ? "Wrap up this session?"
              : dialog === "block"
                ? "Block this participant?"
                : "Report a concern"
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "report" ? (
            <form className="stack" onSubmit={report}>
              <p>
                Describe what happened. Reports are private and available to the
                project administrator for review.
              </p>
              <div>
                <label htmlFor="report-reason">Reason</label>
                <select id="report-reason" name="reason" required>
                  <option value="harassment">Harassment</option>
                  <option value="spam">Spam</option>
                  <option value="inappropriate_content">
                    Inappropriate content
                  </option>
                  <option value="other">Other concern</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-details">Details</label>
                <textarea
                  id="report-details"
                  name="details"
                  required
                  minLength={10}
                  maxLength={2000}
                />
              </div>
              {error && <Notice>{error}</Notice>}
              <div className="dialog-actions">
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => setDialog(null)}
                >
                  Cancel
                </button>
                <button className="btn" disabled={busy}>
                  Submit report
                </button>
              </div>
            </form>
          ) : (
            <>
              <p>
                {dialog === "finish"
                  ? "This closes the session for both of you. Your text conversation remains available, and you can leave feedback."
                  : "This participant will no longer be able to match with you or send learning requests. Your shared active sessions will end."}
              </p>
              {error && <Notice>{error}</Notice>}
              <div className="dialog-actions">
                <button
                  className="btn secondary"
                  onClick={() => setDialog(null)}
                >
                  Go back
                </button>
                <button
                  className={`btn ${dialog === "block" ? "danger" : ""}`}
                  onClick={action}
                  disabled={busy}
                >
                  {busy
                    ? "Saving…"
                    : dialog === "block"
                      ? "Block participant"
                      : "Complete session"}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
function FeedbackForm({
  id,
  previous,
}: {
  id: string;
  previous: Feedback | null;
}) {
  const [rating, setRating] = useState(previous?.rating || 0),
    [comment, setComment] = useState(previous?.comment || ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) {
      setError("Choose a rating from one to five.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await post("feedback", { session_id: id, rating, comment });
      setSuccess("Thanks for sharing your feedback.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <div>
        <h2 style={{ fontSize: "1.45rem" }}>Did something click?</h2>
        <p className="muted small" style={{ marginTop: 8 }}>
          How was this session? Feedback is optional and private to you and the
          project administrator.
        </p>
      </div>
      <div className="rating" role="group" aria-label="Session rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            className={n <= rating ? "chosen" : ""}
            aria-label={`Rate ${n} out of 5`}
            aria-pressed={rating === n}
            key={n}
            onClick={() => setRating(n)}
          >
            <Star size={25} fill={n <= rating ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <div>
        <label htmlFor="feedback-comment">Anything you’d like to add?</label>
        <textarea
          id="feedback-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          placeholder="What helped? What could have been better?"
        />
      </div>
      {error && <Notice>{error}</Notice>}
      {success && <Notice kind="success">{success}</Notice>}
      <button className="btn" disabled={busy}>
        {busy ? "Saving…" : previous ? "Update feedback" : "Share feedback"}
      </button>
    </form>
  );
}
