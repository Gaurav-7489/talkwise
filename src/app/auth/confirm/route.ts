import { NextResponse } from "next/server";
import { serverDb } from "@/lib/supabase/server";
import { safeNext } from "@/lib/validation";
export async function GET(request: Request) {
  const url = new URL(request.url),
    hash = url.searchParams.get("token_hash"),
    type = url.searchParams.get("type");
  if (hash && (type === "signup" || type === "recovery" || type === "email")) {
    const db = await serverDb();
    const { error } = await db.auth.verifyOtp({ token_hash: hash, type });
    if (!error)
      return NextResponse.redirect(
        new URL(
          type === "recovery"
            ? "/reset-password"
            : safeNext(url.searchParams.get("next"), "/onboarding"),
          url.origin,
        ),
      );
  }
  return NextResponse.redirect(
    new URL("/login?error=confirmation", url.origin),
  );
}
