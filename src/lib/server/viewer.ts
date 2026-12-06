import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { serverDb } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/config";
export const requireViewer = cache(async () => {
  if (!hasSupabase()) redirect("/setup");
  const db = await serverDb();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (profileError || !profile)
    throw new Error(
      "Your profile could not be loaded. Check the database setup or try again.",
    );
  return { db, user, profile };
});
