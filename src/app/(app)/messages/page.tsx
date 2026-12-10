import type { Metadata } from "next";
import { NoConversationSelected } from "./view";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <NoConversationSelected />;
}
