import type { Metadata } from "next";
import { AdminOverview } from "./view";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <AdminOverview />;
}
