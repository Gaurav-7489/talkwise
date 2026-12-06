"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useViewer } from "./app-shell";
import { useLiveRefresh, useResource } from "./hooks";
import { Avatar, Empty, Loading, Notice, PageTitle, Status, Modal } from "./ui";
import { formatDate, post } from "@/lib/api";
import type { LearningRequest, Profile } from "@/lib/types";
export function Requests() {
  const { profile } = useViewer(),
    router = useRouter(),
    r = useResource<{
      requests: LearningRequest[];
      people: Record<string, Profile>;
    }>("requests");
  const [tab, setTab] = useState("incoming"),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<{ id: string; action: string } | null>(
      null,
    );
  useLiveRefresh(["learning_requests"], r.reload);
  async function respond(id: string, action: string) {
    setBusy(id);
    setError("");
    try {
      const result = await post<{ session_id: string | null }>(
        `requests/${id}`,
        { action },
      );
      setConfirm(null);
      r.reload();
      if (result.session_id) router.push(`/app/rooms/${result.session_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy("");
    }
  }
  const rows =
    r.data?.requests.filter((q) =>
      tab === "history"
        ? q.status !== "pending"
        : q.status === "pending" &&
          (tab === "incoming"
            ? q.helper_id === profile.id
            : q.learner_id === profile.id),
    ) || [];
  return (
    <div className="stack">
      <PageTitle
        eyebrow="A conversation in the making"
        title="Learning requests"
        description="A good question is waiting for a helpful explanation."
      />
      <div className="tabs" role="tablist" aria-label="Request filters">
        {["incoming", "sent", "history"].map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={`tab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {error && <Notice>{error}</Notice>}
      {r.loading ? (
        <Loading />
      ) : r.error ? (
        <Notice>{r.error}</Notice>
      ) : rows.length ? (
        rows.map((q) => {
          const incoming = q.helper_id === profile.id,
            peer = r.data?.people[incoming ? q.learner_id : q.helper_id];
          return (
            <article className="request-card" key={q.id}>
              <div className="row between">
                <div className="row">
                  <Avatar name={peer?.full_name || "Participant"} />
                  <div>
                    <strong>
                      {peer?.full_name || "Participant unavailable"}
                    </strong>
                    <p className="form-help">
                      {incoming
                        ? "Wants to learn with you"
                        : "Your learning request"}
                    </p>
                  </div>
                </div>
                <Status value={q.status} />
              </div>
              <h3>{q.topic}</h3>
              <p className="description">{q.description}</p>
              <div className="tag-row">
                <span className="pill">{q.mode}</span>
                <span className="pill gray">
                  {formatDate(q.created_at, true)}
                </span>
              </div>
              <div className="actions">
                <span className="small muted">
                  {q.status === "pending"
                    ? "A learning room opens when the helper accepts."
                    : "Request resolved."}
                </span>
                <div className="row wrap">
                  {q.status === "pending" &&
                    (incoming ? (
                      <>
                        <button
                          className="btn secondary compact"
                          disabled={busy === q.id}
                          onClick={() =>
                            setConfirm({ id: q.id, action: "reject" })
                          }
                        >
                          Decline
                        </button>
                        <button
                          className="btn compact"
                          disabled={busy === q.id}
                          onClick={() => respond(q.id, "accept")}
                        >
                          {busy === q.id ? "Opening…" : "Accept & open room"}
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn secondary compact"
                        disabled={busy === q.id}
                        onClick={() =>
                          setConfirm({ id: q.id, action: "cancel" })
                        }
                      >
                        Cancel request
                      </button>
                    ))}
                  {q.session_id && (
                    <Link
                      className="btn compact"
                      href={`/app/rooms/${q.session_id}`}
                    >
                      Open learning room
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })
      ) : (
        <Empty
          title={
            tab === "incoming"
              ? "No incoming requests yet"
              : tab === "sent"
                ? "No requests waiting"
                : "Your request history starts here"
          }
        >
          {tab === "incoming"
            ? "Add your expertise and enable availability in Settings so learners can find you."
            : "Find a helper and send a question, or connect through the matching queue."}
        </Empty>
      )}
      {confirm && (
        <Modal
          title={
            confirm.action === "cancel"
              ? "Cancel this request?"
              : "Decline this request?"
          }
          onClose={() => setConfirm(null)}
        >
          <p>The other participant will see the updated status.</p>
          <div className="dialog-actions">
            <button className="btn secondary" onClick={() => setConfirm(null)}>
              Keep request
            </button>
            <button
              className="btn danger"
              disabled={Boolean(busy)}
              onClick={() => respond(confirm.id, confirm.action)}
            >
              Confirm
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
