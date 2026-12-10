import type { Metadata } from "next";
import { MatchView } from "./view";

export const metadata: Metadata = { title: "Smart match" };

export default function Page() {
  return <MatchView />;
}
