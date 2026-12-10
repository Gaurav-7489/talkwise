import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth/session";
import { ProfileView, type PublicProfile } from "@/components/profile/profile-view";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${decodeURIComponent(username).toLowerCase()}` };
}

export default async function HelperProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const { profile: me, supabase } = await requireOnboardedUser();
  const name = decodeURIComponent(username).toLowerCase();
  if (name === me.username) redirect("/profile");
  const { data } = await supabase.rpc("get_profile", { p_username: name });
  if (!data) notFound();
  return <ProfileView profile={data as unknown as PublicProfile} />;
}
