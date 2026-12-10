import type { Metadata } from "next";
import Link from "next/link";
import { LogOut, Pencil, ShieldOff } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { PageHeader } from "@/components/shared/page-header";
import { UserAvatar } from "@/components/shared/user-avatar";
import { LocalTime } from "@/components/shared/local-time";
import { AvailabilityToggle } from "@/components/dashboard/availability-toggle";
import { PreferencesForm } from "@/components/settings/preferences-form";
import { ChangePasswordForm, DeleteAccountSection } from "@/components/settings/account-forms";
import { BlockButton } from "@/components/safety/block-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Settings" };

const SECTIONS = [
  { id: "account", label: "Account" },
  { id: "availability", label: "Availability" },
  { id: "notifications", label: "Notifications" },
  { id: "privacy", label: "Privacy" },
  { id: "appearance", label: "Appearance" },
  { id: "blocked", label: "Blocked members" },
  { id: "security", label: "Password" },
  { id: "danger", label: "Delete account" },
];

export default async function SettingsPage() {
  const { profile, supabase } = await requireOnboardedUser();
  const [{ data: prefs }, { data: blocked }] = await Promise.all([
    supabase.from("user_preferences").select("notification_preferences, appearance, discoverable, show_online_status").eq("user_id", profile.id).single(),
    supabase.rpc("list_blocked_users"),
  ]);
  const initial = {
    notification_preferences: (prefs?.notification_preferences ?? {}) as Record<string, boolean>,
    appearance: (prefs?.appearance ?? "system") as "system" | "light" | "dark",
    discoverable: prefs?.discoverable ?? true,
    show_online_status: prefs?.show_online_status ?? true,
  };

  return (
    <div>
      <PageHeader title="Settings" description="Manage your account, notifications and privacy." />
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden lg:block">
          <ul className="sticky top-20 space-y-0.5 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-md px-3 py-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <Card id="account" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Account</CardTitle>
              <CardDescription>TalkWise accounts use a username and password only. No email address or phone number is stored.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <UserAvatar name={profile.display_name} src={profile.avatar_url} className="size-12" />
                <div>
                  <p className="font-medium">{profile.display_name}</p>
                  <p className="text-sm text-muted-foreground">
                    @{profile.username} · Member since <LocalTime iso={profile.created_at} mode="date" />
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href="/profile/edit">
                    <Pencil /> Edit profile
                  </Link>
                </Button>
                <form action={logoutAction}>
                  <Button type="submit" variant="ghost">
                    <LogOut /> Log out
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>

          <Card id="availability" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Availability</CardTitle>
              <CardDescription>When you are available, learners can ask you for help right now.</CardDescription>
            </CardHeader>
            <CardContent>
              <AvailabilityToggle userId={profile.id} initial={profile.availability === "available"} />
            </CardContent>
          </Card>

          <Card id="notifications" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Notifications</CardTitle>
              <CardDescription>In-app notifications. TalkWise does not send email or text messages.</CardDescription>
            </CardHeader>
            <CardContent>
              <PreferencesForm userId={profile.id} initial={initial} section="notifications" />
            </CardContent>
          </Card>

          <Card id="privacy" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Privacy</CardTitle>
            </CardHeader>
            <CardContent>
              <PreferencesForm userId={profile.id} initial={initial} section="privacy" />
            </CardContent>
          </Card>

          <Card id="appearance" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Appearance</CardTitle>
              <CardDescription>System follows your device setting.</CardDescription>
            </CardHeader>
            <CardContent>
              <PreferencesForm userId={profile.id} initial={initial} section="appearance" />
            </CardContent>
          </Card>

          <Card id="blocked" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Blocked members</CardTitle>
              <CardDescription>Blocked members cannot find you, message you, call you or send you requests.</CardDescription>
            </CardHeader>
            <CardContent>
              {(blocked ?? []).length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ShieldOff className="size-4" aria-hidden /> You have not blocked anyone.
                </p>
              ) : (
                <ul className="divide-y">
                  {(blocked ?? []).map((b) => (
                    <li key={b.user_id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={b.display_name} src={b.avatar_url} className="size-9" />
                        <div>
                          <p className="text-sm font-medium">{b.display_name}</p>
                          <p className="text-xs text-muted-foreground">
                            @{b.username} · blocked <LocalTime iso={b.blocked_at} mode="relative" />
                          </p>
                        </div>
                      </div>
                      <BlockButton userId={b.user_id} name={b.display_name} blocked />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card id="security" className="scroll-mt-20">
            <CardHeader>
              <CardTitle className="text-base">Change password</CardTitle>
              <CardDescription>
                There is no password reset by email, so keep your password somewhere safe. Changing it signs out your other devices.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChangePasswordForm />
            </CardContent>
          </Card>

          <Card id="danger" className="scroll-mt-20 border-destructive/40">
            <CardHeader>
              <CardTitle className="text-base">Delete account</CardTitle>
            </CardHeader>
            <CardContent>
              <DeleteAccountSection username={profile.username} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
