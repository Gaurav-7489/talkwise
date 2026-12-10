/**
 * Grants (or revokes) the administrator role. Administrator privileges cannot be
 * self-assigned through the app; this script runs with the service-role key.
 *
 *   npm run make-admin -- <username>            grant
 *   npm run make-admin -- <username> --revoke   revoke
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config();

async function main() {
  const [rawUsername, flag] = process.argv.slice(2);
  if (!rawUsername) {
    console.error("Usage: npm run make-admin -- <username> [--revoke]");
    process.exit(1);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (e.g. in .env.local).");
    process.exit(1);
  }
  const username = rawUsername.trim().toLowerCase();
  const role = flag === "--revoke" ? "user" : "admin";
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await admin.from("profiles").update({ role }).eq("username", username).select("username, role");
  if (error) {
    console.error("Failed:", error.message);
    process.exit(1);
  }
  if (!data?.length) {
    console.error(`No user named "${username}".`);
    process.exit(1);
  }
  console.log(`@${data[0]!.username} is now ${data[0]!.role === "admin" ? "an administrator" : "a regular user"}.`);
}

void main();
