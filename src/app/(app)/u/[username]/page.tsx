import type { Metadata } from "next";
import { PersonProfileView } from "@/components/demo/profile-view";

export const metadata: Metadata = { title: "Profile" };

export default async function Page({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <PersonProfileView username={decodeURIComponent(username)} />;
}
