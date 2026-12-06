import { z } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { credentialsSchema } from "@/lib/validation";
import { readBody, HttpError, json } from "./http";
export async function authRoute(request: Request, action: string) {
  const db = await serverDb();
  const origin = new URL(request.url).origin;
  if (action === "register") {
    const input = await readBody(
      request,
      credentialsSchema.extend({
        full_name: z.string().trim().min(2).max(80),
        role_preference: z.enum(["learner", "helper"]).default("learner"),
      }),
    );
    const { data, error } = await db.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.full_name,
          role_preference: input.role_preference,
        },
        emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
      },
    });
    if (error)
      throw new HttpError(
        400,
        error.code === "over_email_send_rate_limit"
          ? "Too many confirmation emails. Please wait before trying again."
          : "We couldn’t register this account. Check your details or try signing in.",
      );
    return json({
      next: data.session ? "/onboarding" : null,
      message: "Check your email to confirm your account, then sign in.",
    });
  }
  if (action === "login") {
    const input = await readBody(
      request,
      z.object({ email: z.email(), password: z.string().min(1).max(128) }),
    );
    const { error } = await db.auth.signInWithPassword(input);
    if (error)
      throw new HttpError(
        400,
        "Unable to sign in. Check your email and password, and confirm your email if required.",
      );
    return json({ next: "/app" });
  }
  if (action === "forgot-password") {
    const { email } = await readBody(
      request,
      z.object({ email: z.email().max(254) }),
    );
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });
    if (error && error.status === 429)
      throw new HttpError(
        429,
        "Please wait a moment before requesting another email.",
      );
    if (error)
      throw new HttpError(
        503,
        "Password recovery is unavailable right now. Please try again later.",
      );
    return json({
      message:
        "If an account exists for this email, a password reset link will arrive shortly.",
    });
  }
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw new HttpError(401, "Please sign in again.");
  if (action === "logout") {
    const { error } = await db.auth.signOut();
    if (error)
      throw new HttpError(503, "We couldn’t sign you out. Please try again.");
    return json({ next: "/" });
  }
  if (action === "reset-password") {
    const input = await readBody(
      request,
      z.object({ password: credentialsSchema.shape.password }),
    );
    const { error } = await db.auth.updateUser({ password: input.password });
    if (error)
      throw new HttpError(
        400,
        "Couldn’t update your password. Use a different password or request a new reset link.",
      );
    return json({ message: "Your password has been updated.", next: "/app" });
  }
  throw new HttpError(404, "Action not found.");
}
