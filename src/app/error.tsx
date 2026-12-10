"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/shared/state-screen";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <StateScreen
      icon={TriangleAlert}
      title="Something went wrong"
      description="An unexpected error occurred. You can try again, and if it keeps happening, reload the page."
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}
