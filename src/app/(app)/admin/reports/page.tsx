import type { Metadata } from "next";
import { AdminReports } from "../view";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <AdminReports />;
}
