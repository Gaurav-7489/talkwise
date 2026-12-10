import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock, GraduationCap, HandHeart, Star, TrendingUp } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { StatTile } from "@/components/shared/stat-tile";
import { EmptyState } from "@/components/shared/empty-state";
import { LocalTime } from "@/components/shared/local-time";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeeklyChart, type WeeklyPoint } from "@/components/progress/weekly-chart";
import { formatDuration } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress" };

type Progress = {
  completed_sessions: number;
  learned_sessions: number;
  helped_sessions: number;
  learning_seconds: number;
  helping_seconds: number;
  topics_explored: number;
  weekly: WeeklyPoint[];
  by_topic: { topic_id: string; name: string; slug: string; learned: number; helped: number; minutes: number; last_at: string }[];
};

export default async function ProgressPage() {
  const { profile, supabase } = await requireOnboardedUser();
  const { data, error } = await supabase.rpc("my_progress");
  const p = data as Progress | null;

  return (
    <div className="space-y-6">
      <PageHeader title="Your progress" description="Calculated from your completed sessions. Nothing here is estimated." />
      {error || !p ? (
        <p role="alert" className="text-sm text-destructive">
          Progress could not be loaded. Refresh the page to try again.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Sessions completed" value={p.completed_sessions} icon={TrendingUp} />
            <StatTile label="Learning time" value={formatDuration(p.learning_seconds)} hint={`${p.learned_sessions} as learner`} icon={GraduationCap} />
            <StatTile label="Helping time" value={formatDuration(p.helping_seconds)} hint={`${p.helped_sessions} as helper`} icon={HandHeart} />
            <StatTile
              label="Rating as helper"
              value={profile.rating_count > 0 ? Number(profile.rating_avg).toFixed(1) : "—"}
              hint={profile.rating_count > 0 ? `${profile.rating_count} rating${profile.rating_count === 1 ? "" : "s"}` : "No ratings yet"}
              icon={Star}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Completed sessions per week</CardTitle>
              <CardDescription>Last 8 weeks, learning and helping combined</CardDescription>
            </CardHeader>
            <CardContent>
              <WeeklyChart data={p.weekly ?? []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Topics</CardTitle>
              <CardDescription>{p.topics_explored} topic{p.topics_explored === 1 ? "" : "s"} explored as a learner</CardDescription>
            </CardHeader>
            <CardContent>
              {p.by_topic.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="No completed sessions yet"
                  description="Complete a session to see your progress by topic."
                  action={
                    <Button asChild>
                      <Link href="/match">Find a helper</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-2 font-medium">Topic</th>
                        <th scope="col" className="py-2 text-right font-medium">Learned</th>
                        <th scope="col" className="py-2 text-right font-medium">Helped</th>
                        <th scope="col" className="py-2 text-right font-medium">Time</th>
                        <th scope="col" className="py-2 text-right font-medium">Last session</th>
                      </tr>
                    </thead>
                    <tbody>
                      {p.by_topic.map((t) => (
                        <tr key={t.topic_id} className="border-b last:border-0">
                          <td className="py-2.5 font-medium">{t.name}</td>
                          <td className="py-2.5 text-right tabular-nums">{t.learned}</td>
                          <td className="py-2.5 text-right tabular-nums">{t.helped}</td>
                          <td className="py-2.5 text-right tabular-nums">
                            <Clock className="mr-1 inline size-3.5 text-muted-foreground" aria-hidden />
                            {formatDuration(t.minutes * 60)}
                          </td>
                          <td className="py-2.5 text-right text-muted-foreground">
                            <LocalTime iso={t.last_at} mode="date" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
