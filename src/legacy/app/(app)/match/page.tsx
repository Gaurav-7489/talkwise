import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { MatchFinder } from "@/components/match/match-finder";

export const metadata: Metadata = { title: "Smart matching" };

export default async function MatchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { profile, supabase } = await requireOnboardedUser();
  const sp = await searchParams;
  const [{ data: topics }, { data: learning }, { data: prefs }] = await Promise.all([
    supabase.from("topics").select("id, name, category").eq("is_active", true).order("name"),
    supabase.from("user_topics").select("topic_id, skill_level").eq("user_id", profile.id).eq("relationship_type", "learn"),
    supabase.from("user_preferences").select("languages").eq("user_id", profile.id).maybeSingle(),
  ]);

  return (
    <div>
      <PageHeader
        title="Smart matching"
        description="Tell us what you need. Helpers are ranked by transparent rules, and you can join a queue if nobody fits right now."
      />
      <MatchFinder
        userId={profile.id}
        topics={topics ?? []}
        learning={learning ?? []}
        languages={prefs?.languages ?? []}
        initialTopicId={typeof sp.topic === "string" ? sp.topic : undefined}
        initialQueueId={typeof sp.queue === "string" ? sp.queue : undefined}
      />
    </div>
  );
}
