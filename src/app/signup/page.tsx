import { redirect } from "next/navigation";

/** There is a single configured account, so new sign-ups go to the sign-in page. */
export default function Page() {
  redirect("/login");
}
