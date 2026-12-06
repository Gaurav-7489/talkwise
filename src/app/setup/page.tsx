import Link from "next/link";
import { Logo } from "@/components/ui";
export default function Setup() {
  return (
    <main id="main" className="error-page">
      <Logo />
      <h1 style={{ marginTop: 40 }}>We’re getting ready.</h1>
      <p>
        Account access hasn’t been enabled for this deployment yet. Please check
        back once the project owner has completed setup.
      </p>
      <Link href="/" className="btn">
        Back to TalkWise
      </Link>
    </main>
  );
}
