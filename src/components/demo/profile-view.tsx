"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, Bookmark, CalendarDays, Clock, Flag, Globe2, Link2, MapPin, MessageSquareText, MoreHorizontal, Pencil, Phone, Send, Star, Users, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PersonAvatar, gradientFor, presenceOf } from "@/components/demo/avatar";
import { METHOD_ICON, SectionTitle, Stars, TopicChip } from "@/components/demo/bits";
import { BlockDialog, ReportDialog, RequestDialog } from "@/components/demo/dialogs";
import { formatResponse } from "@/lib/demo/matching";
import { openConversation, startCall, toggleSaved, useDemo } from "@/lib/demo/store";
import { findTopic, progressStats } from "@/lib/demo/selectors";
import type { Person, TopicLink } from "@/lib/demo/types";
import { METHOD_LABEL } from "@/lib/constants";
import { relativeTime } from "@/lib/format";
import { format } from "date-fns";

const SAMPLE_REVIEWS = [
  "Explained everything step by step and never made me feel slow.",
  "Super patient and really well prepared. Booking again!",
  "Great real-world examples. I finally get it.",
  "Friendly, on time and gave me useful homework.",
  "One session saved me a week of confusion.",
];
const REVIEWERS = ["Rohan K.", "Maya P.", "Leo D.", "Sana A.", "Tom W.", "Isha M."];

export function MyProfileView() {
  const state = useDemo();
  const me = state.me;
  const stats = progressStats(state);
  const reviews = state.sessions.filter((s) => s.feedbackReceived).sort((a, b) => b.feedbackReceived!.at.localeCompare(a.feedbackReceived!.at));

  return (
    <div className="space-y-6">
      <ProfileHeader
        name={me.name}
        hue={me.hue}
        pronouns={me.pronouns}
        headline={me.headline}
        location={me.location}
        languages={me.languages}
        joinedAt={me.joinedAt}
        status={me.availability === "available" ? "online" : me.availability === "busy" ? "busy" : "offline"}
        actions={
          <>
            <Button asChild>
              <Link href="/profile/edit">
                <Pencil /> Edit profile
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const url = `${window.location.origin}/u/${me.username}`;
                navigator.clipboard?.writeText(url).then(
                  () => toast.success("Profile link copied"),
                  () => toast("Copy failed", { description: url }),
                );
              }}
            >
              <Link2 /> Copy link
            </Button>
          </>
        }
        stats={[
          { label: "Rating", value: stats.avgRating ? stats.avgRating.toFixed(1) : "—", icon: Star },
          { label: "Sessions", value: String(stats.completed), icon: CalendarDays },
          { label: "People helped", value: String(stats.helpedPeople), icon: Users },
        ]}
      />
      <ProfileBody
        bio={me.bio}
        teaches={me.teaches}
        learns={me.learns}
        methods={me.methods}
        reviews={reviews.map((s) => ({
          id: s.id,
          who: state.people.find((p) => p.id === s.partnerId)?.name ?? "Member",
          rating: s.feedbackReceived!.rating,
          text: s.feedbackReceived!.comment,
          when: relativeTime(s.feedbackReceived!.at),
        }))}
        editable
      />
    </div>
  );
}

export function PersonProfileView({ username }: { username: string }) {
  const state = useDemo();
  const router = useRouter();
  const person = state.people.find((p) => p.username === username);
  const [requestOpen, setRequestOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);

  if (username === state.me.username) return <MyProfileView />;
  if (!person) {
    return (
      <Card className="mx-auto max-w-md p-10 text-center">
        <p className="text-lg font-semibold">Member not found</p>
        <p className="mt-1 text-sm text-muted-foreground">There is no one called @{username} in the demo.</p>
        <Button asChild className="mt-5">
          <Link href="/discover">Browse people</Link>
        </Button>
      </Card>
    );
  }
  const blocked = state.blocked.includes(person.id);
  const saved = state.saved.includes(person.id);
  const reviews = Array.from({ length: Math.min(3, person.ratingCount) }, (_, i) => ({
    id: `${person.id}-${i}`,
    who: REVIEWERS[(person.hue + i) % REVIEWERS.length]!,
    rating: i === 2 && person.rating < 4.8 ? 4 : 5,
    text: SAMPLE_REVIEWS[(person.hue + i * 2) % SAMPLE_REVIEWS.length]!,
    when: `${(i + 1) * 4} days ago`,
  }));

  return (
    <div className="space-y-6">
      {person.status === "suspended" && (
        <div className="rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 text-sm text-destructive-soft-foreground">This account is suspended by an administrator.</div>
      )}
      <ProfileHeader
        name={person.name}
        hue={person.hue}
        pronouns={person.pronouns}
        headline={person.headline}
        location={person.location}
        languages={person.languages}
        joinedAt={person.joinedAt}
        status={presenceOf(person)}
        actions={
          blocked ? (
            <Button variant="outline" onClick={() => setBlockOpen(true)}>
              <Ban /> Unblock
            </Button>
          ) : (
            <>
              <Button onClick={() => setRequestOpen(true)} disabled={person.status !== "active"}>
                <Send /> Request session
              </Button>
              <Button variant="outline" onClick={() => router.push(`/messages/${openConversation(person.id)}`)}>
                <MessageSquareText /> Message
              </Button>
              <Button variant="outline" size="icon" aria-label={`Video call ${person.name}`} onClick={() => startCall(person.id, "video")}>
                <Video />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-pressed={saved}
                aria-label={saved ? "Remove from saved" : "Save"}
                onClick={() => {
                  toggleSaved(person.id);
                  toast(saved ? "Removed from saved" : "Saved to your list");
                }}
              >
                <Bookmark className={saved ? "fill-current text-primary" : undefined} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="More options">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => startCall(person.id, "voice")}>
                    <Phone /> Voice call
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                    <Flag /> Report
                  </DropdownMenuItem>
                  <DropdownMenuItem destructive onSelect={() => setBlockOpen(true)}>
                    <Ban /> Block
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )
        }
        stats={[
          { label: `${person.ratingCount} reviews`, value: person.rating.toFixed(1), icon: Star },
          { label: "Sessions helped", value: String(person.sessionsHelped), icon: Users },
          { label: "Replies in", value: formatResponse(person.responseMins), icon: Clock },
        ]}
      />
      <ProfileBody bio={person.bio} teaches={person.teaches} learns={person.learns} methods={person.methods} reviews={reviews} reviewsNote="Sample reviews for the demo" />
      {requestOpen && <RequestDialog person={person} open={requestOpen} onOpenChange={setRequestOpen} />}
      <ReportDialog person={person} open={reportOpen} onOpenChange={setReportOpen} />
      <BlockDialog person={person} open={blockOpen} onOpenChange={setBlockOpen} />
    </div>
  );
}

function ProfileHeader({
  name,
  hue,
  pronouns,
  headline,
  location,
  languages,
  joinedAt,
  status,
  actions,
  stats,
}: {
  name: string;
  hue: number;
  pronouns?: string;
  headline: string;
  location: string;
  languages: string[];
  joinedAt: string;
  status: "online" | "busy" | "offline";
  actions: React.ReactNode;
  stats: { label: string; value: string; icon: typeof Star }[];
}) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-28 sm:h-36" style={{ backgroundImage: gradientFor(hue) }} aria-hidden>
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 0, transparent 40%), radial-gradient(circle at 80% 60%, white 0, transparent 35%)" }} />
      </div>
      <div className="px-5 pb-5 sm:px-6">
        <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <PersonAvatar name={name} hue={hue} size="xl" status={status} className="rounded-full ring-4 ring-surface" />
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        <div className="mt-4">
          <h1 className="text-2xl font-semibold">
            {name} {pronouns && <span className="text-base font-normal text-muted-foreground">({pronouns})</span>}
          </h1>
          <p className="mt-0.5 text-muted-foreground">{headline}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden />
              {location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="size-4" aria-hidden />
              {languages.join(", ")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4" aria-hidden />
              Joined {format(new Date(joinedAt), "MMMM yyyy")}
            </span>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-3 divide-x rounded-xl border bg-muted/30">
          {stats.map((s) => (
            <div key={s.label} className="px-3 py-3 text-center">
              <dt className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
                <s.icon className="hidden size-3.5 sm:block" aria-hidden />
                {s.label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}

function ProfileBody({
  bio,
  teaches,
  learns,
  methods,
  reviews,
  reviewsNote,
  editable,
}: {
  bio: string;
  teaches: TopicLink[];
  learns: TopicLink[];
  methods: Person["methods"];
  reviews: { id: string; who: string; rating: number; text: string; when: string }[];
  reviewsNote?: string;
  editable?: boolean;
}) {
  const state = useDemo();
  const chips = (links: TopicLink[]) =>
    links.length === 0 ? (
      <p className="text-sm text-muted-foreground">None yet.</p>
    ) : (
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const t = findTopic(state, l.topicId);
          return t ? <TopicChip key={l.topicId} name={t.name} slug={t.slug} level={l.level} /> : null;
        })}
      </div>
    );
  const edit = editable ? (
    <Button asChild variant="ghost" size="sm">
      <Link href="/profile/edit">Edit</Link>
    </Button>
  ) : undefined;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <SectionTitle title="About" action={edit} />
          <p className="px-5 pb-5 text-[15px] leading-relaxed whitespace-pre-line">{bio || "No bio yet."}</p>
        </Card>
        <Card>
          <SectionTitle title="Reviews" description={reviewsNote} />
          <ul className="divide-y px-5 pb-2">
            {reviews.length === 0 && <li className="pb-4 text-sm text-muted-foreground">No reviews yet.</li>}
            {reviews.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{r.who}</p>
                  <Stars value={r.rating} />
                </div>
                {r.text && <p className="mt-1 text-sm text-muted-foreground">“{r.text}”</p>}
                <p className="mt-1 text-[11px] text-muted-foreground">{r.when}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="space-y-6">
        <Card>
          <SectionTitle title="Can teach" action={edit} />
          <div className="px-5 pb-5">{chips(teaches)}</div>
        </Card>
        <Card>
          <SectionTitle title="Wants to learn" action={edit} />
          <div className="px-5 pb-5">{chips(learns)}</div>
        </Card>
        <Card>
          <SectionTitle title="Meets over" />
          <div className="flex gap-2 px-5 pb-5">
            {methods.map((m) => {
              const Icon = METHOD_ICON[m];
              return (
                <span key={m} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm">
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  {METHOD_LABEL[m]}
                </span>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
