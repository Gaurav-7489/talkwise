import type { Metadata } from "next";
import { AdminTopics } from "../view";

export const metadata: Metadata = { title: "Topics" };

export default function Page() {
  return <AdminTopics />;
}
