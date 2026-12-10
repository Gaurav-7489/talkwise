"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function SessionNotes({ sessionId, initialNotes, readOnly }: { sessionId: string; initialNotes: string; readOnly: boolean }) {
  const supabase = getSupabaseBrowserClient();
  const [notes, setNotes] = useState(initialNotes);
  const [saved, setSaved] = useState(initialNotes);
  const [saving, setSaving] = useState(false);
  const dirty = notes !== saved;

  async function save() {
    setSaving(true);
    const { error } = await supabase.rpc("update_session_notes", { p_session_id: sessionId, p_notes: notes });
    setSaving(false);
    if (error) toast.error(friendlyError(error));
    else {
      setSaved(notes);
      toast.success("Notes saved");
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="session-notes">Shared notes</Label>
      <Textarea
        id="session-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={5000}
        rows={6}
        readOnly={readOnly}
        placeholder={readOnly ? "No notes were added." : "Key points, links and next steps. Both participants can edit these notes."}
      />
      {!readOnly && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{notes.length}/5000</p>
          <Button size="sm" variant={dirty ? "default" : "outline"} onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? <Loader2 className="animate-spin" /> : dirty ? <Save /> : <Check />} {dirty ? "Save notes" : "Saved"}
          </Button>
        </div>
      )}
    </div>
  );
}
