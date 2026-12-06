import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/server/viewer";
import { AppShell } from "@/components/app-shell";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireViewer();
  if (!profile.onboarding_completed) redirect("/onboarding");
  return (
    <AppShell profile={profile} email={user.email || ""}>
      {children}
    </AppShell>
  );
}
