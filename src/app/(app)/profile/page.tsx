import type { Metadata } from "next";
import { MyProfileView } from "@/components/demo/profile-view";

export const metadata: Metadata = { title: "Your profile" };

export default function Page() {
  return <MyProfileView />;
}
