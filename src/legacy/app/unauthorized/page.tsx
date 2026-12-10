import { ShieldAlert } from "lucide-react";
import { StateScreen } from "@/components/shared/state-screen";

export const metadata = { title: "Access denied" };

export default function UnauthorizedPage() {
  return (
    <StateScreen
      icon={ShieldAlert}
      title="You do not have access"
      description="This area is restricted. If you believe you should have access, contact a TalkWise administrator."
      action={{ href: "/dashboard", label: "Go to dashboard" }}
    />
  );
}
