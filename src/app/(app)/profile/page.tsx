import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth/session";
import { ProfileView, type PublicProfile } from "@/components/profile/profile-view";

export const metadata: Metadata = { title: "My profile" };

export default async function MyProfilePage() {
  const { profile, supabase } = await requireOnboardedUser();
  const { data } = await supabase.rpc("get_profile", { p_username: profile.username });
  if (!data) notFound();
  return <ProfileView profile={data as unknown as PublicProfile} />;
}
