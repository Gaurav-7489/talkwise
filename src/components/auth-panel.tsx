"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo, Notice } from "./ui";
import { post } from "@/lib/api";
type Screen = "login" | "register" | "forgot-password" | "reset-password";
const copy = {
  login: {
    title: "Good to see you.",
    description: "Your next moment of clarity starts here.",
    button: "Log in",
  },
  register: {
    title: "Let’s learn together.",
    description: "A curious mind is all you need to get started.",
    button: "Create account",
  },
  "forgot-password": {
    title: "Let’s get you back in.",
    description: "We’ll send a link to reset your password.",
    button: "Send reset link",
  },
  "reset-password": {
    title: "A fresh start.",
    description: "Choose a new password for your TalkWise account.",
    button: "Update password",
  },
};
export function AuthPanel({
  screen,
  confirmationError = false,
  initialRole = "learner",
}: {
  screen: Screen;
  confirmationError?: boolean;
  initialRole?: "learner" | "helper";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(
      confirmationError
        ? "This confirmation link is invalid or has expired. Request a new password reset link or try signing in."
        : "",
    ),
    [success, setSuccess] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const values = {
      ...Object.fromEntries(new FormData(e.currentTarget)),
      role_preference: initialRole,
    };
    try {
      const result = await post<{ next?: string; message?: string }>(
        `auth/${screen}`,
        values,
      );
      if (result.next) {
        router.replace(result.next);
        router.refresh();
      } else setSuccess(result.message || "Done.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const text = copy[screen];
  return (
    <main id="main" className="auth-page">
      <section className="auth-story">
        <Logo />
        <div>
          <span
            className="pill"
            style={{
              background: "#28573f",
              color: "var(--lime)",
              border: 0,
              marginBottom: 24,
            }}
          >
            Curiosity looks good on you
          </span>
          <h2>
            A little conversation.
            <br />A lot of clarity.
          </h2>
          <p>
            There’s someone who can help it click. And something you know that
            could help someone else.
          </p>
        </div>
        <span className="story-footer">
          Ask openly. Explain kindly. Learn together.
        </span>
      </section>
      <section className="auth-content">
        <div className="auth-form">
          <span className="eyebrow">Welcome to TalkWise</span>
          <h1>{text.title}</h1>
          <p>{text.description}</p>
          <form onSubmit={submit}>
            {screen === "register" && (
              <div>
                <label htmlFor="full_name">Full name</label>
                <input
                  id="full_name"
                  name="full_name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Your full name"
                />
              </div>
            )}
            {screen !== "reset-password" && (
              <div>
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                />
              </div>
            )}
            {screen !== "forgot-password" && (
              <div>
                <label htmlFor="password">
                  {screen === "reset-password" ? "New password" : "Password"}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={
                    screen === "login" ? "current-password" : "new-password"
                  }
                  required
                  minLength={screen === "login" ? 1 : 10}
                  maxLength={72}
                  aria-describedby={
                    screen !== "login" ? "password-help" : undefined
                  }
                />
                {screen !== "login" && (
                  <p id="password-help" className="form-help">
                    Use at least 10 characters.
                  </p>
                )}
              </div>
            )}
            {screen === "login" && (
              <Link href="/forgot-password" className="text-link">
                Forgot password?
              </Link>
            )}
            {error && <Notice>{error}</Notice>}
            {success && <Notice kind="success">{success}</Notice>}
            <button className="btn wide" disabled={busy}>
              {busy ? "Please wait…" : text.button}
            </button>
          </form>
          <div className="auth-switch">
            {screen === "login" ? (
              <>
                New here?{" "}
                <Link href="/register" className="text-link">
                  Create an account
                </Link>
              </>
            ) : screen === "register" ? (
              <>
                Already part of the community?{" "}
                <Link href="/login" className="text-link">
                  Log in
                </Link>
              </>
            ) : (
              <Link href="/login" className="text-link">
                Back to log in
              </Link>
            )}
          </div>
          <p
            className="form-help"
            style={{ textAlign: "center", marginTop: 25 }}
          >
            By using TalkWise, follow our{" "}
            <Link href="/community" className="text-link">
              community guide
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-link">
              privacy information
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
