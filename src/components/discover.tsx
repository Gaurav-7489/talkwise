"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { useResource } from "./hooks";
import { Avatar, Empty, Loading, Notice, PageTitle, Status } from "./ui";
import { post } from "@/lib/api";
import type { Helper, Mode, Topic } from "@/lib/types";
export function Discover({ initialTopic = "" }: { initialTopic?: string }) {
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [topic, setTopic] = useState(initialTopic),
    [available, setAvailable] = useState(true),
    [page, setPage] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search);
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);
  const params = new URLSearchParams({
    q: query,
    topic,
    available: String(available),
    page: String(page),
  });
  const r = useResource<{ helpers: Helper[]; count: number }>(
      `helpers?${params}`,
    ),
    topics = useResource<{ topics: Topic[] }>("topics");
  return (
    <>
      <PageTitle
        eyebrow="A helpful mind is out there"
        title="Find your learning partner"
        description="Explore people, topics, and a different way to understand."
        action={
          <Link className="btn secondary" href="/app/match">
            Try the matching queue
          </Link>
        }
      />
      <div className="filters">
        <div className="search-area">
          <label htmlFor="helper-search">Search people or topics</label>
          <div className="search-field">
            <Search size={18} />
            <input
              id="helper-search"
              placeholder="Try Python, SQL, or a name"
              maxLength={80}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label htmlFor="topic-filter">Expertise</label>
          <select
            id="topic-filter"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All topics</option>
            {topics.data?.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => {
              setAvailable(e.target.checked);
              setPage(0);
            }}
          />
          Available now
        </label>
      </div>
      {topics.error && <Notice>{topics.error}</Notice>}
      {r.loading ? (
        <Loading label="Finding helpful minds…" />
      ) : r.error ? (
        <Notice>{r.error}</Notice>
      ) : (
        <>
          <p className="count-label">
            {r.data?.count || 0} {r.data?.count === 1 ? "helper" : "helpers"}{" "}
            found
          </p>
          {r.data?.helpers.length ? (
            <div className="helper-grid">
              {r.data.helpers.map((h) => (
                <article className="helper-card" key={h.id}>
                  <div className="row between" style={{ width: "100%" }}>
                    <Avatar name={h.full_name} url={h.avatar_url} />
                    <Status value={h.available ? "available" : "unavailable"} />
                  </div>
                  <h3>{h.full_name}</h3>
                  <p className="bio">
                    {h.bio ||
                      "Ready to share what they know. Explore their topics and start a conversation."}
                  </p>
                  <div className="tag-row">
                    {h.skills.slice(0, 3).map((s) => (
                      <span className="pill" key={s}>
                        {topics.data?.topics.find((t) => t.id === s)?.name || s}
                      </span>
                    ))}
                  </div>
                  <p className="small muted">
                    {h.modes
                      .map((m) => m[0].toUpperCase() + m.slice(1))
                      .join(" · ")}
                  </p>
                  <Link className="btn secondary" href={`/app/helpers/${h.id}`}>
                    Meet {h.full_name.split(" ")[0]}
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <Empty title="A little quiet on this topic">
              Try another topic or turn off the availability filter. You can
              also join the queue and wait for a compatible partner.
            </Empty>
          )}
          {(r.data?.count || 0) > 24 && (
            <div className="pager">
              <button
                className="btn secondary compact"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span className="small">Page {page + 1}</span>
              <button
                className="btn secondary compact"
                disabled={(page + 1) * 24 >= (r.data?.count || 0)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
export function HelperProfile({ id }: { id: string }) {
  const r = useResource<{ helper: Helper }>(`helpers/${id}`),
    topics = useResource<{ topics: Topic[] }>("topics");
  if (r.loading) return <Loading />;
  if (r.error || !r.data)
    return <Notice>{r.error || "This helper is unavailable."}</Notice>;
  const h = r.data.helper;
  return (
    <>
      <PageTitle
        eyebrow="Meet your learning partner"
        title="A little about this helpful mind"
        action={
          <Link className="text-link" href="/app/discover">
            Back to helpers
          </Link>
        }
      />
      <div className="profile-grid">
        <section
          style={{
            background: "white",
            borderRadius: 18,
            border: "1px solid var(--line)",
          }}
        >
          <div className="profile-cover" />
          <div className="profile-body">
            <Avatar name={h.full_name} url={h.avatar_url} large />
            <div className="profile-header">
              <div>
                <h1>{h.full_name}</h1>
                <p className="muted small" style={{ marginTop: 10 }}>
                  Peer learning helper · expertise is self-described
                </p>
              </div>
              <Status value={h.available ? "available" : "unavailable"} />
            </div>
            <div className="stack">
              <section>
                <h3>About</h3>
                <p className="description">
                  {h.bio || "This helper hasn’t added an introduction yet."}
                </p>
              </section>
              <section>
                <h3 style={{ marginBottom: 15 }}>Topics I can explain</h3>
                <div className="tag-row">
                  {h.skills.map((s) => (
                    <span key={s} className="pill green">
                      {topics.data?.topics.find((t) => t.id === s)?.name || s}
                    </span>
                  ))}
                </div>
              </section>
              <section>
                <h3 style={{ marginBottom: 15 }}>Ways to connect</h3>
                <div className="tag-row">
                  {h.modes.map((m) => (
                    <span key={m} className="pill purple">
                      {m}
                    </span>
                  ))}
                </div>
              </section>
              {h.interests.length > 0 && (
                <section>
                  <h3>Other interests</h3>
                  <p className="description">{h.interests.join(", ")}</p>
                </section>
              )}
            </div>
          </div>
        </section>
        <RequestForm helper={h} topics={topics.data?.topics || []} />
      </div>
    </>
  );
}
function RequestForm({ helper, topics }: { helper: Helper; topics: Topic[] }) {
  const router = useRouter(),
    [mode, setMode] = useState<Mode>(helper.modes[0]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    try {
      await post("requests", { ...values, helper_id: helper.id, mode });
      router.push("/app/requests");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel" style={{ alignSelf: "start" }}>
      <h2 style={{ fontSize: "1.5rem", marginBottom: 12 }}>
        Let’s make it click.
      </h2>
      <p className="muted small" style={{ marginBottom: 22 }}>
        Tell {helper.full_name.split(" ")[0]} what you’d like to understand.
      </p>
      <form className="stack" onSubmit={submit}>
        <div>
          <label htmlFor="request-topic">Topic area</label>
          <select id="request-topic" name="topic_id" required>
            {helper.skills.map((s) => (
              <option value={s} key={s}>
                {topics.find((t) => t.id === s)?.name || s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="request-title">What’s your question?</label>
          <input
            id="request-title"
            name="topic"
            required
            minLength={3}
            maxLength={120}
            placeholder="e.g. Understanding async functions"
          />
        </div>
        <div>
          <label htmlFor="request-description">A little more context</label>
          <textarea
            id="request-description"
            name="description"
            required
            minLength={10}
            maxLength={1500}
            placeholder="What have you tried? Where are you getting stuck?"
          />
        </div>
        <div>
          <label htmlFor="request-mode">Communication mode</label>
          <select
            id="request-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as Mode)}
          >
            {helper.modes.map((m) => (
              <option key={m} value={m}>
                {m[0].toUpperCase() + m.slice(1)}
              </option>
            ))}
          </select>
          <p className="form-help">
            Voice and video require the media service to be enabled.
          </p>
        </div>
        {!helper.available && (
          <Notice kind="info">
            This helper is not accepting requests right now.
          </Notice>
        )}
        {error && <Notice>{error}</Notice>}
        <button className="btn" disabled={busy || !helper.available}>
          {busy ? "Sending…" : "Send learning request"}
        </button>
      </form>
    </section>
  );
}
