import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session";
import { SettingsView } from "./view";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  return <SettingsView signedInAs={(await getSessionUser()) ?? ""} />;
}
