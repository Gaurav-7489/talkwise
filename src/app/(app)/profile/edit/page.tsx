import type { Metadata } from "next";
import { ProfileEditView } from "./view";

export const metadata: Metadata = { title: "Edit profile" };

export default function Page() {
  return <ProfileEditView />;
}
