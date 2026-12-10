"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PasswordInput } from "@/components/auth/password-input";
import { loginAction, registerAction, type AuthFormState } from "@/lib/auth/actions";

type Mode = "login" | "register";

export function AuthForm({ mode, next, notice }: { mode: Mode; next?: string; notice?: string }) {
  const action = mode === "login" ? loginAction : registerAction;
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(action, {});
  const isLogin = mode === "login";

  return (
    <form action={formAction} className="grid gap-5" noValidate>
      {notice && !state.error && (
        <Alert variant="info">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      {state.error && (
        <Alert variant="destructive" aria-live="assertive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {isLogin && next && <input type="hidden" name="next" value={next} />}

      <div className="grid gap-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={40}
          defaultValue={state.values?.username}
          aria-invalid={Boolean(state.fieldErrors?.username)}
          aria-describedby={state.fieldErrors?.username ? "username-error" : isLogin ? undefined : "username-hint"}
          autoFocus
        />
        {state.fieldErrors?.username ? (
          <p id="username-error" className="text-sm text-destructive">
            {state.fieldErrors.username}
          </p>
        ) : (
          !isLogin && (
            <p id="username-hint" className="text-xs text-muted-foreground">
              3–20 characters. Letters, numbers and underscores, starting with a letter.
            </p>
          )
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          required
          maxLength={72}
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? "password-error" : isLogin ? undefined : "password-hint"}
        />
        {state.fieldErrors?.password ? (
          <p id="password-error" className="text-sm text-destructive">
            {state.fieldErrors.password}
          </p>
        ) : (
          !isLogin && (
            <p id="password-hint" className="text-xs text-muted-foreground">
              At least 8 characters with a letter and a number. There is no password recovery, so keep it safe.
            </p>
          )
        )}
      </div>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <Loader2 className="animate-spin" />}
        {isLogin ? "Log in" : "Create account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {isLogin ? (
          <>
            New to TalkWise?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
