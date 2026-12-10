import Link from "next/link";
import { CalendarDays, CheckCircle2, GraduationCap, HandHeart, Languages, MinusCircle, Pencil, Shield, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { UserAvatar } from "@/components/shared/user-avatar";
import { RatingBadge } from "@/components/shared/rating";
import { LocalTime } from "@/components/shared/local-time";
import { RequestSessionDialog } from "@/components/requests/request-session-dialog";
import { BlockButton } from "@/components/safety/block-button";
import { ReportDialog } from "@/components/safety/report-dialog";
import { SKILL_LABEL, type SkillLevel } from "@/lib/constants";

export type PublicProfile = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  role: string;
  availability: string;
  account_status: string;
  is_online: boolean;
  rating_avg: number | null;
  rating_count: number;
  helped_sessions_count: number;
  learned_sessions_count: number;
  languages: string[];
  created_at: string;
  is_self: boolean;
  blocked_by_me: boolean;
  topics: { topic_id: string; name: string; slug: string; category: string; relationship_type: "learn" | "teach"; skill_level: string }[];
  recent_feedback: { rating: number; comment: string; created_at: string; topic_name: string }[];
};

export function ProfileView({ profile }: { profile: PublicProfile }) {
  const teach = profile.topics.filter((t) => t.relationship_type === "teach");
  const learn = profile.topics.filter((t) => t.relationship_type === "learn");
  const available = profile.availability === "available";

  return (
    <div className="space-y-6">
      {profile.blocked_by_me && (
        <Alert variant="warning">
          <AlertDescription>You have blocked this member. Unblock them to interact again.</AlertDescription>
        </Alert>
      )}
      <section className="rounded-lg border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <UserAvatar name={profile.display_name} src={profile.avatar_url} className="size-20 text-xl" online={profile.is_online} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{profile.display_name}</h1>
              {profile.role === "admin" && (
                <Badge variant="secondary">
                  <Shield /> Admin
                </Badge>
              )}
              {profile.account_status !== "active" && <Badge variant="destructive">Suspended</Badge>}
            </div>
            <p className="text-muted-foreground">@{profile.username}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-1.5">
                {available ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <MinusCircle className="size-4 text-muted-foreground" aria-hidden />}
                {available ? "Available to help" : "Not available right now"}
              </span>
              <span className="text-muted-foreground">{profile.is_online ? "Online now" : "Offline"}</span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-4" aria-hidden /> Joined <LocalTime iso={profile.created_at} mode="date" />
              </span>
            </div>
            {profile.bio && <p className="mt-4 max-w-2xl whitespace-pre-line">{profile.bio}</p>}
          </div>
          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
            {profile.is_self ? (
              <Button asChild variant="outline">
                <Link href="/profile/edit">
                  <Pencil /> Edit profile
                </Link>
              </Button>
            ) : (
              <>
                {!profile.blocked_by_me && teach.length > 0 && profile.account_status === "active" && (
                  <RequestSessionDialog
                    helper={{ id: profile.id, display_name: profile.display_name }}
                    topics={teach.map((t) => ({ topic_id: t.topic_id, name: t.name, skill_level: t.skill_level }))}
                    helperAvailable={available}
                  />
                )}
                <BlockButton userId={profile.id} name={profile.display_name} blocked={profile.blocked_by_me} />
                <ReportDialog userId={profile.id} name={profile.display_name} />
              </>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border bg-surface p-4">
          <p className="text-sm text-muted-foreground">Rating as helper</p>
          <div className="mt-2">
            {profile.rating_count > 0 ? (
              <p className="flex items-center gap-1.5 text-2xl font-semibold">
                <Star className="size-5 fill-warning text-warning" aria-hidden />
                {Number(profile.rating_avg).toFixed(1)}
                <span className="text-sm font-normal text-muted-foreground">({profile.rating_count})</span>
              </p>
            ) : (
              <RatingBadge avg={null} count={0} />
            )}
          </div>
        </div>
        <div className="rounded-lg border bg-surface p-4">
          <p className="text-sm text-muted-foreground">Sessions helped</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{profile.helped_sessions_count}</p>
        </div>
        <div className="rounded-lg border bg-surface p-4">
          <p className="text-sm text-muted-foreground">Sessions learned</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{profile.learned_sessions_count}</p>
        </div>
        <div className="rounded-lg border bg-surface p-4">
          <p className="text-sm text-muted-foreground">Languages</p>
          <p className="mt-2 text-sm">{profile.languages.length ? profile.languages.join(", ") : "Not specified"}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <TopicCard title="Can help with" icon={HandHeart} topics={teach} empty="Not teaching any topics yet." />
        <TopicCard title="Wants to learn" icon={GraduationCap} topics={learn} empty="No learning topics yet." />
      </div>

      {profile.recent_feedback.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {profile.recent_feedback.map((f, i) => (
                <li key={i} className="py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Star className="size-3.5 fill-warning text-warning" aria-hidden /> {f.rating}
                    </span>
                    <span className="text-muted-foreground">
                      {f.topic_name} · <LocalTime iso={f.created_at} mode="relative" />
                    </span>
                  </div>
                  <p className="mt-1 text-sm">{f.comment}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {profile.languages.length === 0 && profile.is_self && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Languages className="size-4" aria-hidden /> Add your languages to improve matching.
        </p>
      )}
    </div>
  );
}

function TopicCard({
  title,
  icon: Icon,
  topics,
  empty,
}: {
  title: string;
  icon: typeof HandHeart;
  topics: PublicProfile["topics"];
  empty: string;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {topics.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y">
            {topics.map((t) => (
              <li key={t.topic_id} className="flex items-center justify-between py-2.5">
                <Link href={`/discover?topic=${t.topic_id}`} className="text-sm font-medium hover:underline">
                  {t.name}
                </Link>
                <Badge variant="secondary">{SKILL_LABEL[t.skill_level as SkillLevel]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
