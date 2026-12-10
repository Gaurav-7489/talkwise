"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Activity, CalendarCheck, Eye, Flag, Pencil, Plus, Search, ShieldAlert, ShieldCheck, Users, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { AdminNav } from "@/components/admin/admin-nav";
import { DailyChart } from "@/components/admin/daily-chart";
import { PersonAvatar, presenceOf } from "@/components/demo/avatar";
import { Kpi, SectionTitle, SimulatedBadge } from "@/components/demo/bits";
import { setPersonStatus, toggleTopicActive, updateReportStatus, upsertTopic, useDemo } from "@/lib/demo/store";
import { TOPIC_CATEGORIES } from "@/lib/demo/seed";
import type { Person, Report, Topic } from "@/lib/demo/types";
import { REPORT_REASONS } from "@/lib/constants";
import { relativeTime } from "@/lib/format";
import { format } from "date-fns";

export function AdminFrame({ children }: { children: React.ReactNode }) {
  const state = useDemo();
  const open = state.reports.filter((r) => r.status === "open" || r.status === "reviewing").length;
  if (state.me.role !== "admin") {
    return <EmptyState icon={ShieldAlert} title="Administrators only" description="Your account doesn't have access to this area." />;
  }
  return (
    <div>
      <PageHeader title="Administration" description="Moderate members, review reports and manage topics." actions={<SimulatedBadge label="Demo data" />} />
      <AdminNav openReports={open} />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export function AdminOverview() {
  const state = useDemo();
  const daily = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (13 - i));
      const wave = Math.sin(i * 0.9) * 0.5 + 0.5;
      return { day: d.toISOString(), sessions: Math.round(18 + wave * 14 + (i % 3) * 3 + i), registrations: Math.round(4 + ((i * 7) % 5) + wave * 4) };
    });
  }, []);
  const members = state.people.length + 1;
  const online = state.people.filter((p) => p.online).length;
  const openReports = state.reports.filter((r) => r.status === "open" || r.status === "reviewing").length;
  const topTopics = [...state.topics].sort((a, b) => b.learners - a.learners).slice(0, 6).map((t) => ({ name: t.name, minutes: t.learners }));
  const newest = [...state.people].sort((a, b) => b.joinedAt.localeCompare(a.joinedAt)).slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Members" value={members} hint={`${state.people.filter((p) => p.status === "suspended").length} suspended`} icon={Users} />
        <Kpi label="Online now" value={online} hint="Updates every few seconds" icon={Activity} tone="success" />
        <Kpi label="Sessions (14 days)" value={daily.reduce((n, d) => n + d.sessions, 0)} icon={CalendarCheck} tone="violet" />
        <Kpi label="Open reports" value={openReports} hint={openReports ? "Need review" : "All clear"} icon={Flag} tone="warning" />
      </section>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Sessions per day" description="Last 14 days" />
          <div className="px-5 pb-5">
            <DailyChart data={daily} dataKey="sessions" label="Sessions" />
          </div>
        </Card>
        <Card>
          <SectionTitle title="New members per day" description="Last 14 days" />
          <div className="px-5 pb-5">
            <DailyChart data={daily} dataKey="registrations" label="Registrations" />
          </div>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Most popular topics" description="By number of learners" />
          <div className="px-5 pb-5">
            <TopicBarsCount rows={topTopics} />
          </div>
        </Card>
        <Card>
          <SectionTitle
            title="Newest members"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/users">All users</Link>
              </Button>
            }
          />
          <ul className="space-y-1 px-3 pb-3">
            {newest.map((p) => (
              <li key={p.id}>
                <Link href={`/u/${p.username}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent/60">
                  <PersonAvatar name={p.name} hue={p.hue} size="sm" status={presenceOf(p)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">@{p.username}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{relativeTime(p.joinedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function TopicBarsCount({ rows }: { rows: { name: string; minutes: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.minutes));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="font-medium">{r.name}</span>
            <span className="text-muted-foreground tabular-nums">{r.minutes} learners</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-[var(--series-1)]" style={{ width: `${(r.minutes / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export function AdminUsers() {
  const state = useDemo();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [target, setTarget] = useState<Person | null>(null);
  const list = state.people.filter(
    (p) => (status === "all" || p.status === status) && `${p.name} ${p.username} ${p.location}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members" aria-label="Search members" className="pl-9" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="sm:w-44" aria-label="Status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Member</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">Location</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">Rating</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">Joined</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <Link href={`/u/${p.username}`} className="flex items-center gap-3">
                      <PersonAvatar name={p.name} hue={p.hue} size="sm" status={presenceOf(p)} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{p.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">@{p.username}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{p.location}</td>
                  <td className="hidden px-4 py-3 tabular-nums sm:table-cell">{p.rating.toFixed(1)}</td>
                  <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">{format(new Date(p.joinedAt), "d MMM yyyy")}</td>
                  <td className="px-4 py-3">
                    <Badge variant={p.status === "active" ? "success" : "destructive"}>{p.status === "active" ? "Active" : "Suspended"}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant={p.status === "active" ? "outline" : "soft"} onClick={() => setTarget(p)}>
                      {p.status === "active" ? "Suspend" : "Reactivate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No members match.</p>}
      </Card>
      {target && <StatusDialog person={target} onClose={() => setTarget(null)} />}
    </div>
  );
}

function StatusDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const suspend = person.status === "active";
  const [reason, setReason] = useState("");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{suspend ? `Suspend ${person.name}?` : `Reactivate ${person.name}?`}</DialogTitle>
          <DialogDescription>{suspend ? "They will be hidden from Discover and matching. The reason is recorded in the audit log." : "They will be able to use TalkWise again."}</DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason.trim().length < 5) return;
            setPersonStatus(person.id, suspend ? "suspended" : "active", reason.trim());
            toast.success(suspend ? `${person.name} suspended` : `${person.name} reactivated`);
            onClose();
          }}
        >
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="mod-reason">Reason (required)</Label>
            <Textarea id="mod-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="At least 5 characters" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant={suspend ? "destructive" : "default"} disabled={reason.trim().length < 5}>
              {suspend ? "Suspend" : "Reactivate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */

const REPORT_VARIANT: Record<Report["status"], "destructive" | "warning" | "success" | "secondary"> = {
  open: "destructive",
  reviewing: "warning",
  resolved: "success",
  dismissed: "secondary",
};

export function AdminReports() {
  const state = useDemo();
  const [filter, setFilter] = useState<"active" | "closed">("active");
  const list = state.reports.filter((r) => (filter === "active" ? r.status === "open" || r.status === "reviewing" : r.status === "resolved" || r.status === "dismissed"));
  const name = (id: string) => (id === "me" ? state.me.name : state.people.find((p) => p.id === id)?.name ?? "Member");
  const reasonLabel = (v: string) => REPORT_REASONS.find((r) => r.value === v)?.label ?? v;

  return (
    <div>
      <div className="mb-4 inline-flex rounded-lg border bg-surface p-0.5" role="radiogroup" aria-label="Report filter">
        {(["active", "closed"] as const).map((f) => (
          <button key={f} role="radio" aria-checked={filter === f} onClick={() => setFilter(f)} className={`rounded-md px-3 py-1 text-sm font-medium capitalize ${filter === f ? "bg-muted" : "text-muted-foreground"}`}>
            {f}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={filter === "active" ? "No open reports" : "No closed reports"} description="Reports submitted by members appear here." />
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {list.map((r) => {
            const involvesMe = r.reporterId === "me" || r.reportedId === "me";
            return (
              <li key={r.id}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={REPORT_VARIANT[r.status]} className="capitalize">
                          {r.status}
                        </Badge>
                        <span className="text-sm font-semibold">{reasonLabel(r.reason)}</span>
                        <span className="text-xs text-muted-foreground">· {relativeTime(r.at)}</span>
                      </div>
                      <p className="mt-2 text-sm">
                        <span className="text-muted-foreground">Reported member:</span> <span className="font-medium">{name(r.reportedId)}</span>{" "}
                        <span className="text-muted-foreground">by</span> <span className="font-medium">{name(r.reporterId)}</span>
                      </p>
                      {r.details && <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-sm">{r.details}</p>}
                      {involvesMe && <p className="mt-2 text-xs text-muted-foreground">You can&apos;t moderate a report that involves you.</p>}
                    </div>
                    {!involvesMe && (r.status === "open" || r.status === "reviewing") && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {r.status === "open" && (
                          <Button size="sm" variant="outline" onClick={() => (updateReportStatus(r.id, "reviewing"), toast("Marked as under review"))}>
                            <Eye /> Review
                          </Button>
                        )}
                        <Button size="sm" onClick={() => (updateReportStatus(r.id, "resolved"), toast.success("Report resolved"))}>
                          <ShieldCheck /> Resolve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => (updateReportStatus(r.id, "dismissed"), toast("Report dismissed"))}>
                          <XCircle /> Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Topics                                                              */
/* ------------------------------------------------------------------ */

export function AdminTopics() {
  const state = useDemo();
  const [editing, setEditing] = useState<Topic | "new" | null>(null);
  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {state.topics.filter((t) => t.active).length} active of {state.topics.length} topics
        </p>
        <Button size="sm" onClick={() => setEditing("new")}>
          <Plus /> New topic
        </Button>
      </div>
      <Card className="overflow-hidden">
        <ul className="divide-y">
          {state.topics.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {t.name}
                  {!t.active && <Badge variant="secondary">Inactive</Badge>}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.category} · {t.learners} learners · {t.helpers} helpers
                </p>
              </div>
              <Button size="icon-sm" variant="ghost" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}>
                <Pencil />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  toggleTopicActive(t.id);
                  toast(t.active ? `${t.name} deactivated` : `${t.name} activated`);
                }}
              >
                {t.active ? "Deactivate" : "Activate"}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      {editing && <TopicDialog topic={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TopicDialog({ topic, onClose }: { topic?: Topic; onClose: () => void }) {
  const [name, setName] = useState(topic?.name ?? "");
  const [category, setCategory] = useState(topic?.category ?? TOPIC_CATEGORIES[0]!);
  const [description, setDescription] = useState(topic?.description ?? "");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{topic ? "Edit topic" : "New topic"}</DialogTitle>
        </DialogHeader>
        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) return;
            upsertTopic({ id: topic?.id, name: name.trim(), category, description: description.trim() });
            toast.success(topic ? "Topic updated" : "Topic created");
            onClose();
          }}
        >
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="t-name">Name</Label>
            <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="t-cat">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="t-cat">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOPIC_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label htmlFor="t-desc">Description</Label>
            <Textarea id="t-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={name.trim().length < 2}>
              {topic ? "Save" : "Create topic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

const ACTION_LABEL: Record<string, string> = {
  suspend_user: "Suspended member",
  reactivate_user: "Reactivated member",
  review_report: "Started reviewing report",
  resolve_report: "Resolved report",
  dismiss_report: "Dismissed report",
  create_topic: "Created topic",
  update_topic: "Updated topic",
  activate_topic: "Activated topic",
  deactivate_topic: "Deactivated topic",
};

export function AdminLogs() {
  const state = useDemo();
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">When</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Action</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Target</th>
              <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {state.audit.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{format(new Date(a.at), "d MMM, p")}</td>
                <td className="px-4 py-3 font-medium">{ACTION_LABEL[a.action] ?? a.action}</td>
                <td className="px-4 py-3">{a.target}</td>
                <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{a.reason ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">Actions are performed by {state.me.name} (demo administrator).</p>
    </Card>
  );
}
