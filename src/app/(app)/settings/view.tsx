"use client";

import { useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Download, FlaskConical, KeyRound, Laptop, LogOut, Moon, PhoneIncoming, RotateCcw, Sun, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { PersonAvatar } from "@/components/demo/avatar";
import { SectionTitle } from "@/components/demo/bits";
import { getState, resetDemo, simulateIncomingCall, simulateIncomingRequest, unblockPerson, updateSettings, useDemo } from "@/lib/demo/store";
import { findPerson } from "@/lib/demo/selectors";
import type { Settings } from "@/lib/demo/types";
import { cn } from "@/lib/utils";
import { logout } from "@/lib/auth/actions";

export function SettingsView({ signedInAs }: { signedInAs: string }) {
  const state = useDemo();
  const { theme, setTheme } = useTheme();
  const [resetOpen, setResetOpen] = useState(false);
  const [signingOut, startSignOut] = useTransition();
  const s = state.settings;

  const toggle = (key: keyof Settings, label: string) => (checked: boolean) => {
    updateSettings({ [key]: checked });
    toast(`${label} ${checked ? "on" : "off"}`);
  };

  function exportData() {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "talkwise-demo-data.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings" description="Appearance, notifications, privacy and demo controls." />

      <Card>
        <SectionTitle title="Appearance" description="Choose how TalkWise looks on this device." />
        <div className="grid grid-cols-3 gap-3 px-5 pb-5" role="radiogroup" aria-label="Theme">
          {[
            { value: "light", label: "Light", icon: Sun },
            { value: "dark", label: "Dark", icon: Moon },
            { value: "system", label: "System", icon: Laptop },
          ].map((t) => (
            <button
              key={t.value}
              role="radio"
              aria-checked={theme === t.value}
              onClick={() => setTheme(t.value)}
              className={cn(
                "group overflow-hidden rounded-xl border text-left transition-all hover:border-primary/40",
                theme === t.value && "border-primary ring-2 ring-primary/20",
              )}
            >
              <div className={cn("flex h-16 gap-1.5 p-2", t.value === "dark" ? "bg-slate-900" : t.value === "light" ? "bg-slate-100" : "bg-gradient-to-r from-slate-100 from-50% to-slate-900 to-50%")} aria-hidden>
                <span className={cn("w-4 rounded", t.value === "dark" ? "bg-slate-700" : "bg-white")} />
                <span className="flex flex-1 flex-col gap-1">
                  <span className={cn("h-2 w-2/3 rounded", t.value === "dark" ? "bg-slate-700" : "bg-white")} />
                  <span className="h-2 w-1/3 rounded bg-blue-500" />
                </span>
              </div>
              <span className="flex items-center gap-2 px-3 py-2 text-sm font-medium">
                <t.icon className="size-4 text-muted-foreground" aria-hidden />
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle title="Notifications" description="In the demo, notifications appear in the bell menu and as pop-ups." />
        <div className="divide-y px-5 pb-2">
          <Row id="n-msg" label="New messages" description="When someone sends you a message" checked={s.notifyMessages} onChange={toggle("notifyMessages", "Message notifications")} />
          <Row id="n-req" label="Learning requests" description="When you receive or someone accepts a request" checked={s.notifyRequests} onChange={toggle("notifyRequests", "Request notifications")} />
          <Row id="n-rem" label="Session reminders" description="Before a scheduled session starts" checked={s.notifyReminders} onChange={toggle("notifyReminders", "Reminders")} />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Privacy" />
        <div className="divide-y px-5 pb-2">
          <Row id="p-online" label="Show when I'm online" description="Others see a green dot on your avatar" checked={s.showOnline} onChange={toggle("showOnline", "Online status")} />
          <Row id="p-visible" label="Show my profile in Discover" description="Turn off to hide from search and matching" checked={s.profileVisible} onChange={toggle("profileVisible", "Profile visibility")} />
          <Row id="p-req" label="Accept new requests" description="Pause incoming requests while you're busy" checked={s.allowRequests} onChange={toggle("allowRequests", "New requests")} />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Blocked members" description="Blocked members can't message you or send requests." />
        <div className="px-5 pb-5">
          {state.blocked.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven&apos;t blocked anyone.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {state.blocked.map((id) => {
                const p = findPerson(state, id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-3 px-3 py-2.5">
                    <PersonAvatar name={p.name} hue={p.hue} size="sm" />
                    <span className="flex-1 text-sm font-medium">{p.name}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        unblockPerson(id);
                        toast.success(`${p.name} unblocked`);
                      }}
                    >
                      Unblock
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <Card className="border-warning/40">
        <SectionTitle title="Demo controls" description="Sample data lives in your browser only. Only the sign-in is checked on the server." action={<FlaskConical className="size-5 text-warning" aria-hidden />} />
        <div className="space-y-4 px-5 pb-5">
          <Row
            id="d-replies"
            label="Simulated replies"
            description="Partners answer your messages and accept requests after a few seconds"
            checked={s.simulateReplies}
            onChange={toggle("simulateReplies", "Simulated replies")}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => simulateIncomingRequest()}>
              <UserPlus /> Incoming request
            </Button>
            <Button variant="outline" size="sm" onClick={() => simulateIncomingCall(undefined, "video")}>
              <PhoneIncoming /> Incoming call
            </Button>
            <Button variant="outline" size="sm" onClick={exportData}>
              <Download /> Export data (JSON)
            </Button>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setResetOpen(true)}>
              <RotateCcw /> Reset demo data
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle title="Account" />
        <div className="flex items-start gap-3 px-5 pb-5 text-sm">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <KeyRound className="size-4 text-muted-foreground" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <p>
              Signed in as <strong className="font-semibold">{signedInAs}</strong>
            </p>
            <p className="text-muted-foreground">
              The username and password are set on the server with the <code className="rounded bg-muted px-1 py-0.5 text-xs">TALKWISE_USERNAME</code> and{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">TALKWISE_PASSWORD</code> environment variables, so they cannot be changed from here.
            </p>
          </div>
          <Button variant="outline" size="sm" className="shrink-0" onClick={() => startSignOut(() => logout())} disabled={signingOut}>
            <LogOut /> Log out
          </Button>
        </div>
      </Card>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>All changes made in this browser go back to the original sample data.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resetDemo();
                toast.success("Demo data reset");
              }}
            >
              Reset data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Row({ id, label, description, checked, onChange }: { id: string; label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-sm text-muted-foreground">{description}</span>
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
