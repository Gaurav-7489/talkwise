import { Ban } from "lucide-react";
import { StateScreen } from "@/components/shared/state-screen";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/lib/auth/actions";

export const metadata = { title: "Account suspended" };

export default function SuspendedPage() {
  return (
    <StateScreen
      icon={Ban}
      title="Your account is suspended"
      description="A TalkWise administrator has suspended this account, so you cannot use the platform right now. If you think this is a mistake, contact the TalkWise team."
      action={
        <form action={logoutAction}>
          <Button type="submit" variant="outline">
            Log out
          </Button>
        </form>
      }
    />
  );
}
