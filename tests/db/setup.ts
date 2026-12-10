import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  // These tests create and delete users. Refuse to run against anything but a local stack.
  throw new Error(`Database tests only run against a local Supabase stack (NEXT_PUBLIC_SUPABASE_URL=${url || "unset"}).`);
}
if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  throw new Error("Local Supabase keys are missing from .env.local. Run `npx supabase status` and copy them.");
}
