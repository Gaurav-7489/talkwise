import type { Metadata } from "next";
import { AdminLogs } from "../view";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <AdminLogs />;
}
