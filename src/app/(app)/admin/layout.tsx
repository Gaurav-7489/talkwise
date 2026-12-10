import type { Metadata } from "next";
import { AdminFrame } from "./view";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Administration · TalkWise" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AdminFrame>{children}</AdminFrame>;
}
