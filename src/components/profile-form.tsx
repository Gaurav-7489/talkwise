"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, post } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import type { Mode, Profile, Role, Topic, Block } from "@/lib/types";
import { useResource } from "./hooks";
import { Avatar, Notice, Loading, PageTitle } from "./ui";
type ProfileData = {
  profile: Profile;
  skills: string[];
  topics: Topic[];
  avatar_url: string | null;
};
export function ProfileEditor({
  onboarding = false,
}: {
  onboarding?: boolean;
}) {
  const r = useResource<ProfileData>("profile");
  if (r.loading) return <Loading />;
  if (r.error || !r.data)
    return <Notice>{r.error || "Your profile could not be loaded."}</Notice>;
  return (
    <ProfileForm
      key={r.data.profile.updated_at}
      data={r.data}
      onboarding={onboarding}
    />
  );
}
function TopicChecks({
  topics,
  value,
  onChange,
  prefix,
}: {
  topics: Topic[];
  value: string[];
  onChange: (v: string[]) => void;
  prefix: string;
}) {
  return (
    <div className="topic-choices">
      {topics.map((t) => (
        <label className="topic-choice" key={t.id}>
          <input
            type="checkbox"
            id={`${prefix}-${t.id}`}
            checked={value.includes(t.id)}
            onChange={() =>
              onChange(
                value.includes(t.id)
                  ? value.filter((x) => x !== t.id)
                  : [...value, t.id],
              )
            }
          />
          {t.name}
        </label>
      ))}
    </div>
  );
}
function ProfileForm({
  data,
  onboarding,
}: {
  data: ProfileData;
  onboarding: boolean;
}) {
  const router = useRouter();
  const p = data.profile;
  const [name, setName] = useState(p.full_name),
    [bio, setBio] = useState(p.bio),
    [role, setRole] = useState<Role>(p.role_preference),
    [topics, setTopics] = useState(p.preferred_topics),
    [skills, setSkills] = useState(data.skills),
    [modes, setModes] = useState<Mode[]>(p.modes),
    [interests, setInterests] = useState(p.interests.join(", ")),
    [available, setAvailable] = useState(p.available),
    [avatar, setAvatar] = useState(p.avatar_path),
    [photo, setPhoto] = useState(data.avatar_url),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api<{ path: string; url: string }>("avatar", {
        method: "POST",
        body: form,
      });
      setAvatar(r.path);
      setPhoto(r.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const parsed = profileSchema.safeParse({
      full_name: name,
      bio,
      role_preference: role,
      preferred_topics: topics,
      skills,
      modes,
      interests: interests
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
      available,
      avatar_path: avatar,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      await post("profile", parsed.data);
      if (onboarding) router.replace("/app");
      else setSuccess("Your profile has been saved.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="profile-form stack">
      <section className="panel stack">
        <div className="row">
          <Avatar name={name} url={photo} large />
          <div>
            <label htmlFor="photo">Profile photo</label>
            <input
              id="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => upload(e.target.files?.[0])}
            />
            <p className="form-help">
              {uploading ? "Uploading…" : "JPG, PNG, or WebP · up to 3 MB"}
            </p>
            {avatar && (
              <button
                type="button"
                className="btn ghost compact"
                onClick={() => {
                  setAvatar(null);
                  setPhoto(null);
                }}
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="full-name">Full name</label>
          <input
            id="full-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="bio">A little about you</label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={500}
            placeholder="What are you curious about? How do you like to help?"
          />
          <p className="form-help">
            {bio.length}/500 characters · visible to signed-in members
          </p>
        </div>
      </section>
      <section className="panel field-section">
        <h2>How would you like to take part?</h2>
        <p>Choose a starting point. You can change it anytime.</p>
        <div className="choice-grid">
          {(["learner", "helper", "both"] as Role[]).map((r) => (
            <label className="choice" key={r}>
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
              />
              {r === "both"
                ? "A bit of both"
                : r === "learner"
                  ? "I want to learn"
                  : "I want to help"}
            </label>
          ))}
        </div>
      </section>
      <section className="panel field-section">
        <h2>What do you want to learn?</h2>
        <p>
          Select at least one topic. We’ll keep it close at hand in your
          workspace.
        </p>
        <TopicChecks
          prefix="learning"
          topics={data.topics}
          value={topics}
          onChange={setTopics}
        />
      </section>
      <section className="panel field-section">
        <h2>What can you help with?</h2>
        <p>
          {role === "learner"
            ? "Optional for learners. Share a topic you know well."
            : "Choose at least one topic you feel comfortable explaining."}
        </p>
        <TopicChecks
          prefix="expertise"
          topics={data.topics}
          value={skills}
          onChange={setSkills}
        />
      </section>
      <section className="panel stack">
        <div>
          <label htmlFor="interests">Other interests</label>
          <input
            id="interests"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            maxLength={330}
            placeholder="Reading, robotics, illustration"
          />
          <p className="form-help">
            Separate up to eight interests with commas.
          </p>
        </div>
        <div>
          <label>How would you like to connect?</label>
          <div className="choice-grid">
            {(["text", "voice", "video"] as Mode[]).map((m) => (
              <label className="choice" key={m}>
                <input
                  type="checkbox"
                  checked={modes.includes(m)}
                  onChange={() =>
                    setModes(
                      modes.includes(m)
                        ? modes.filter((x) => x !== m)
                        : [...modes, m],
                    )
                  }
                />
                {m[0].toUpperCase() + m.slice(1)}
              </label>
            ))}
          </div>
          <p className="form-help">
            Voice and video are available when the project’s media service is
            configured.
          </p>
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          I’m available for requests and matching
        </label>
      </section>
      {error && <Notice>{error}</Notice>}
      {success && <Notice kind="success">{success}</Notice>}
      <button className="btn" disabled={busy || uploading}>
        {busy ? "Saving…" : onboarding ? "Enter my workspace" : "Save profile"}
      </button>
    </form>
  );
}
export function AccountSettings({ email }: { email: string }) {
  const router = useRouter();
  const [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const blocks = useResource<{ blocks: Block[] }>("blocks");
  async function change(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await post("auth/reset-password", { password });
      setSuccess("Your password has been updated.");
      setPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function unblock(id: string) {
    try {
      await api("blocks", {
        method: "DELETE",
        body: JSON.stringify({ user_id: id }),
      });
      blocks.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await post("auth/logout");
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
      setBusy(false);
    }
  }
  return (
    <div className="profile-form stack" style={{ marginTop: 30 }}>
      <form onSubmit={change} className="panel stack">
        <h2 style={{ fontSize: "1.25rem" }}>Account settings</h2>
        <p className="muted small">Signed in as {email}</p>
        <div>
          <label htmlFor="new-password">New password</label>
          <input
            type="password"
            id="new-password"
            minLength={10}
            maxLength={72}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button className="btn secondary" disabled={busy}>
          Change password
        </button>
        {error && <Notice>{error}</Notice>}
        {success && <Notice kind="success">{success}</Notice>}
      </form>
      <section className="panel stack">
        <h2 style={{ fontSize: "1.25rem" }}>Blocked participants</h2>
        {blocks.error && <Notice>{blocks.error}</Notice>}
        {blocks.data?.blocks.length ? (
          blocks.data.blocks.map((b) => (
            <div className="row between" key={b.blocked_id}>
              <span className="small">
                Participant {b.blocked_id.slice(0, 8)}
              </span>
              <button
                className="btn secondary compact"
                onClick={() => unblock(b.blocked_id)}
              >
                Unblock
              </button>
            </div>
          ))
        ) : (
          <p className="muted small">You haven’t blocked anyone.</p>
        )}
        <p className="form-help">
          Unblocking allows future contact. It doesn’t reopen completed
          sessions.
        </p>
      </section>
      <button className="btn secondary" disabled={busy} onClick={logout}>
        Log out
      </button>
    </div>
  );
}
export function SettingsPage() {
  return (
    <>
      <PageTitle
        eyebrow="Make yourself at home"
        title="Your profile & settings"
        description="A little about you makes it easier to connect."
      />
      <ProfileEditor />
    </>
  );
}
