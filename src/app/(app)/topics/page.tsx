import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { TopicBrowser } from "@/components/topics/topic-browser";

export const metadata: Metadata = { title: "Topics" };

export default async function TopicsPage() {
  const { profile, supabase } = await requireOnboardedUser();
  const [{ data: topics }, { data: mine }] = await Promise.all([
    supabase.rpc("topic_overview"),
    supabase.from("user_topics").select("topic_id, relationship_type").eq("user_id", profile.id),
  ]);
  return (
    <div>
      <PageHeader
        title="Topics"
        description="Browse what members learn and teach. Mark topics to learn or teach; set your skill level in your profile."
      />
      <TopicBrowser
        userId={profile.id}
        topics={(topics ?? []).map((t) => ({ ...t, helpers: Number(t.helpers), learners: Number(t.learners) }))}
        mine={(mine ?? []) as { topic_id: string; relationship_type: "learn" | "teach" }[]}
      />
    </div>
  );
}
