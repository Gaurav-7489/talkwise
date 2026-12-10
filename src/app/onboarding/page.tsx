import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { OnboardingWizard } from "@/components/profile/onboarding-wizard";
import { Logo } from "@/components/brand/logo";
import type { SkillLevel } from "@/lib/constants";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const { profile, supabase } = await requireUser();
  if (profile.onboarding_completed) redirect("/dashboard");

  const [{ data: topics }, { data: userTopics }, { data: prefs }] = await Promise.all([
    supabase.from("topics").select("id, name, category").eq("is_active", true).order("category").order("name"),
    supabase.from("user_topics").select("topic_id, relationship_type, skill_level").eq("user_id", profile.id),
    supabase.from("user_preferences").select("languages").eq("user_id", profile.id).maybeSingle(),
  ]);

  const learn: Record<string, SkillLevel> = {};
  const teach: Record<string, SkillLevel> = {};
  for (const row of userTopics ?? []) {
    (row.relationship_type === "learn" ? learn : teach)[row.topic_id] = row.skill_level as SkillLevel;
  }

  return (
    <div className="min-h-dvh">
      <header className="px-6 py-5">
        <Logo href="/onboarding" />
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl px-4 pb-16">
        <OnboardingWizard
          userId={profile.id}
          username={profile.username}
          initial={{
            display_name: profile.display_name,
            bio: profile.bio,
            avatar_url: profile.avatar_url,
            availability: profile.availability === "available",
            languages: prefs?.languages ?? [],
            learn,
            teach,
          }}
          topics={topics ?? []}
        />
      </main>
    </div>
  );
}
