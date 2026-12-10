"use client";

import { useRef, useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/shared/user-avatar";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function AvatarUpload({
  userId,
  name,
  value,
  onChange,
}: {
  userId: string;
  name: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const supabase = getSupabaseBrowserClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File) {
    const ext = TYPES[file.type];
    if (!ext) return toast.error("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return toast.error("Images can be at most 2 MB.");
    setBusy(true);
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      setBusy(false);
      return toast.error("Upload failed. Please try again.");
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    // Remove previous avatar files to avoid orphans.
    const { data: existing } = await supabase.storage.from("avatars").list(userId);
    const stale = (existing ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
    if (stale.length) await supabase.storage.from("avatars").remove(stale);
    setBusy(false);
    onChange(data.publicUrl);
  }

  async function remove() {
    setBusy(true);
    const { data: existing } = await supabase.storage.from("avatars").list(userId);
    if (existing?.length) await supabase.storage.from("avatars").remove(existing.map((f) => `${userId}/${f.name}`));
    setBusy(false);
    onChange(null);
  }

  return (
    <div className="flex items-center gap-4">
      <UserAvatar name={name} src={value} className="size-16 text-base" />
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Upload profile picture"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = "";
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Upload />} {value ? "Change picture" : "Upload picture"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={remove} disabled={busy}>
            <Trash2 /> Remove
          </Button>
        )}
      </div>
    </div>
  );
}
