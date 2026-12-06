"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/types";
import { supabaseConfig } from "./config";
export function browserDb() {
  const { url, key } = supabaseConfig();
  return createBrowserClient<Database>(url, key);
}
