import { redirect } from "next/navigation";

/** The demo opens straight on the dashboard. */
export default function Home() {
  redirect("/dashboard");
}
