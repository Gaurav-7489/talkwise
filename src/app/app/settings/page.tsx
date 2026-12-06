import { requireViewer } from "@/lib/server/viewer";
import { SettingsPage, AccountSettings } from "@/components/profile-form";
export default async function Page() {
  const { user } = await requireViewer();
  return (
    <>
      <SettingsPage />
      <AccountSettings email={user.email || ""} />
    </>
  );
}
