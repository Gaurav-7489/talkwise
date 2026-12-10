import { requireOnboardedUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { LiveProvider, type UnreadCounts } from "@/components/providers/live-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, supabase } = await requireOnboardedUser();
  const { data } = await supabase.rpc("unread_counts");
  const counts = (data as UnreadCounts | null) ?? { messages: 0, notifications: 0, requests: 0 };
  return (
    <LiveProvider userId={profile.id} initialCounts={counts}>
      <AppShell
        user={{
          id: profile.id,
          username: profile.username,
          display_name: profile.display_name,
          avatar_url: profile.avatar_url,
          role: profile.role,
        }}
      >
        {children}
      </AppShell>
    </LiveProvider>
  );
}
