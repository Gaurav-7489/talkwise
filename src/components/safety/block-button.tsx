"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function BlockButton({
  userId,
  name,
  blocked,
  size = "sm",
  variant = "outline",
}: {
  userId: string;
  name: string;
  blocked: boolean;
  size?: "sm" | "default";
  variant?: "outline" | "ghost";
}) {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(block: boolean) {
    setBusy(true);
    const { error } = await supabase.rpc(block ? "block_user" : "unblock_user", { p_user_id: userId });
    setBusy(false);
    if (error) return toast.error(friendlyError(error));
    toast.success(block ? `${name} is blocked` : `${name} is unblocked`);
    router.refresh();
  }

  if (blocked) {
    return (
      <Button size={size} variant={variant} onClick={() => run(false)} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <ShieldOff />} Unblock
      </Button>
    );
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size={size} variant={variant} disabled={busy}>
          <Ban /> Block
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Block {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            You will no longer be able to message, call or send requests to each other, and you will not appear in each
            other&apos;s searches. Pending requests and open sessions between you will be cancelled. You can unblock later from
            Settings.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction destructive onClick={() => run(true)}>
            Block
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
