import { redirect } from "next/navigation";

/** Sign-in is turned off in the demo build. */
export default function Page() {
  redirect("/dashboard");
}
