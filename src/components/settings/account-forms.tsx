"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { changePasswordAction, deleteAccountAction } from "@/lib/auth/actions";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function ChangePasswordForm() {
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function field(name: keyof typeof values, label: string, autoComplete: string, hint?: string) {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={name}>{label}</Label>
        <PasswordInput
          id={name}
          name={name}
          autoComplete={autoComplete}
          value={values[name]}
          onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : hint ? `${name}-hint` : undefined}
          required
        />
        {hint && !errors[name] && (
          <p id={`${name}-hint`} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
        {errors[name] && (
          <p id={`${name}-error`} className="text-xs text-destructive">
            {errors[name]}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="max-w-md space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await changePasswordAction(values);
          if (res.ok) {
            toast.success(res.message ?? "Password updated");
            setValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
            setErrors({});
          } else {
            setErrors(res.fieldErrors ?? {});
            toast.error(res.error);
          }
        });
      }}
    >
      {field("currentPassword", "Current password", "current-password")}
      {field("newPassword", "New password", "new-password", "8–72 characters, with at least one letter and one number.")}
      {field("confirmPassword", "Confirm new password", "new-password")}
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Update password
      </Button>
    </form>
  );
}

export function DeleteAccountSection({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <Alert variant="destructive">
        <AlertTitle>This permanently deletes your account</AlertTitle>
        <AlertDescription>
          Your profile, topics, preferences and notifications are removed and your open requests and sessions are cancelled. Messages and feedback you
          exchanged stay visible to the other member without your name. TalkWise has no password recovery and no email on file, so a deleted account
          cannot be restored.
        </AlertDescription>
      </Alert>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) {
            setTyped("");
            setPassword("");
            setError(null);
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="destructive">
            <Trash2 /> Delete my account
          </Button>
        </DialogTrigger>
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              startTransition(async () => {
                const res = await deleteAccountAction({ username: typed, password });
                // On success the action redirects; only failures return here.
                if (res && !res.ok) setError(res.error);
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>
                Type <strong className="font-mono text-foreground">{username}</strong> and your password to confirm.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-username">Username</Label>
              <Input id="confirm-username" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Password</Label>
              <PasswordInput id="confirm-password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Keep my account
              </Button>
              <Button type="submit" variant="destructive" disabled={pending || typed.trim().toLowerCase() !== username || !password}>
                {pending && <Loader2 className="animate-spin" />} Delete permanently
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
