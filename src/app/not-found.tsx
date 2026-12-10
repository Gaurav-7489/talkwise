import { SearchX } from "lucide-react";
import { StateScreen } from "@/components/shared/state-screen";

export default function NotFound() {
  return (
    <StateScreen
      icon={SearchX}
      title="Page not found"
      description="The page you are looking for does not exist or is no longer available."
      action={{ href: "/", label: "Back to TalkWise" }}
    />
  );
}
