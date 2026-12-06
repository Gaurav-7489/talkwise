import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="error-page">
      <h1>This page wandered off.</h1>
      <p>Let’s get you back to a learning conversation.</p>
      <Link href="/app" className="btn">
        Go to your workspace
      </Link>
    </main>
  );
}
