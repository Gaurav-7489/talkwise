import type { Metadata } from "next";
import { ProgressView } from "./view";

export const metadata: Metadata = { title: "Progress" };

export default function Page() {
  return <ProgressView />;
}
