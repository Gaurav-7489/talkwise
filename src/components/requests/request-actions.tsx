"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Button } from "@/components/ui/button";

export function IncomingRequestActions({ requestId }: { requestId: string }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "reject" | null>(null);

  async function respond(accept: boolean) {
    setBusy(accept ? "accept" : "reject");
    const { data, error } = await supabase.rpc("respond_to_request", { p_request_id: requestId, p_accept: accept });
    setBusy(null);
    if (error) {
      toast.error(friendlyError(error));
      router.refresh();
      return;
    }
    if (accept && data) {
      toast.success("Request accepted. Your session is ready.");
      router.push(`/sessions/${data}`);
    } else {
      toast.success("Request declined");
      router.refresh();
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={() => respond(false)} disabled={busy !== null}>
        {busy === "reject" ? <Loader2 className="animate-spin" /> : <X />} Decline
      </Button>
      <Button size="sm" onClick={() => respond(true)} disabled={busy !== null}>
        {busy === "accept" ? <Loader2 className="animate-spin" /> : <Check />} Accept
      </Button>
    </div>
  );
}

export function CancelRequestButton({ requestId }: { requestId: string }) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const { error } = await supabase.rpc("cancel_request", { p_request_id: requestId });
        setBusy(false);
        if (error) toast.error(friendlyError(error));
        else toast.success("Request cancelled");
        router.refresh();
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <X />} Cancel request
    </Button>
  );
}
