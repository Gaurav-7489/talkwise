import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/session";
import { PageHeader } from "@/components/shared/page-header";
import { ProfileEditForm } from "@/components/profile/profile-edit-form";
import type { SkillLevel } from "@/lib/constants";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage() {
  const { profile, supabase } = await requireOnboardedUser();
  const [{ data: topics }, { data: userTopics }, { data: prefs }] = await Promise.all([
    supabase.from("topics").select("id, name, category").eq("is_active", true).order("category").order("name"),
    supabase.from("user_topics").select("topic_id, relationship_type, skill_level").eq("user_id", profile.id),
    supabase.from("user_preferences").select("languages").eq("user_id", profile.id).maybeSingle(),
  ]);
  const learn: Record<string, SkillLevel> = {};
  const teach: Record<string, SkillLevel> = {};
  for (const r of userTopics ?? []) (r.relationship_type === "learn" ? learn : teach)[r.topic_id] = r.skill_level as SkillLevel;

  return (
    <div className="max-w-3xl">
      <PageHeader title="Edit profile" description="Update how other members see you and what you learn or teach." />
      <ProfileEditForm
        userId={profile.id}
        username={profile.username}
        topics={topics ?? []}
        initial={{
          display_name: profile.display_name,
          bio: profile.bio,
          avatar_url: profile.avatar_url,
          availability: profile.availability === "available",
          languages: prefs?.languages ?? [],
          learn,
          teach,
        }}
      />
    </div>
  );
}
