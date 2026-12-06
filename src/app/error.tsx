"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="error-page">
      <h1>We couldn’t load this page.</h1>
      <p>
        Your connection or account service may be unavailable. Please try again.
      </p>
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="btn" onClick={reset}>
          Try again
        </button>
        <Link className="btn secondary" href="/">
          Go home
        </Link>
      </div>
    </main>
  );
}
