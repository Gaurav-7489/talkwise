import type { Metadata } from "next";
import { TopicsView } from "./view";

export const metadata: Metadata = { title: "Topics" };

export default function Page() {
  return <TopicsView />;
}
