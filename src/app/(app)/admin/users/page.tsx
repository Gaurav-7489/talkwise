import type { Metadata } from "next";
import { AdminUsers } from "../view";

export const metadata: Metadata = { title: "Users" };

export default function Page() {
  return <AdminUsers />;
}
