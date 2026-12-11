import { redirect } from "next/navigation";

/** Not used in this build: there is one account, which cannot be suspended. */
export default function Page() {
  redirect("/dashboard");
}
