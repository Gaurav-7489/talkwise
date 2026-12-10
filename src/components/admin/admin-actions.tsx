"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, ShieldCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { topicAdminSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/** Suspend or reactivate a member; a reason is required and logged. */
export function UserStatusButton({ userId, username, status, isSelf }: { userId: string; username: string; status: string; isSelf: boolean }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const suspending = status === "active";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.rpc("admin_set_account_status", {
      p_user_id: userId,
      p_status: suspending ? "suspended" : "active",
      p_reason: reason,
    });
    setBusy(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success(suspending ? `@${username} suspended` : `@${username} reactivated`);
    setOpen(false);
    setReason("");
    router.refresh();
  }

  if (isSelf) return <span className="text-xs text-muted-foreground">You</span>;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={suspending ? "outline" : "soft"}>
          {suspending ? <UserX /> : <ShieldCheck />} {suspending ? "Suspend" : "Reactivate"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {suspending ? "Suspend" : "Reactivate"} @{username}?
            </DialogTitle>
            <DialogDescription>
              {suspending
                ? "The member is signed out of the app, hidden from discovery, and their pending requests and open sessions are cancelled. The other participants are notified."
                : "The member can sign in and use TalkWise again."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="status-reason">Reason (recorded in the audit log)</Label>
            <Textarea id="status-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={suspending ? "destructive" : "default"} disabled={busy || reason.trim().length < 3}>
              {busy && <Loader2 className="animate-spin" />} {suspending ? "Suspend member" : "Reactivate member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const REPORT_STATUSES = [
  { value: "reviewing", label: "Reviewing" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
] as const;

export function ReportReviewButton({ reportId, current }: { reportId: string; current: string }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<string>(current === "open" ? "reviewing" : current);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.rpc("admin_update_report", { p_report_id: reportId, p_status: status, p_note: note });
    setBusy(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success("Report updated");
    setOpen(false);
    setNote("");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Review
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Update report</DialogTitle>
            <DialogDescription>Status changes are recorded in the audit log. Suspend the member from the Users page if needed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="report-status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="report-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="report-note">Resolution note</Label>
            <Textarea id="report-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Topic = { id: string; name: string; category: string; description: string; is_active: boolean };

export function TopicDialog({ topic, categories }: { topic?: Topic; categories: string[] }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({
    name: topic?.name ?? "",
    category: topic?.category ?? categories[0] ?? "",
    description: topic?.description ?? "",
    is_active: topic?.is_active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = topicAdminSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    const { error } = await supabase.rpc("admin_save_topic", {
      // null creates a new topic.
      p_id: (topic?.id ?? null) as string,
      p_name: parsed.data.name,
      p_category: parsed.data.category,
      p_description: parsed.data.description,
      p_is_active: parsed.data.is_active,
    });
    setBusy(false);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success(topic ? "Topic updated" : "Topic created");
    setOpen(false);
    if (!topic) setValues({ name: "", category: values.category, description: "", is_active: true });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {topic ? (
          <Button size="icon-sm" variant="ghost" aria-label={`Edit ${topic.name}`}>
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus /> New topic
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <DialogHeader>
            <DialogTitle>{topic ? `Edit ${topic.name}` : "New topic"}</DialogTitle>
            <DialogDescription>Deactivated topics are hidden from members but kept for existing sessions.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="topic-name">Name</Label>
            <Input id="topic-name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} maxLength={60} aria-invalid={Boolean(errors.name)} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="topic-category">Category</Label>
            <Input
              id="topic-category"
              list="topic-categories"
              value={values.category}
              onChange={(e) => setValues((v) => ({ ...v, category: e.target.value }))}
              maxLength={40}
              aria-invalid={Boolean(errors.category)}
            />
            <datalist id="topic-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {errors.category && <p className="text-xs text-destructive">{errors.category}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="topic-description">Description</Label>
            <Textarea
              id="topic-description"
              value={values.description}
              onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
              rows={3}
              maxLength={300}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="topic-active">Active</Label>
            <Switch id="topic-active" checked={values.is_active} onCheckedChange={(v) => setValues((s) => ({ ...s, is_active: v }))} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />} {topic ? "Save changes" : "Create topic"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
