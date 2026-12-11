import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, MessagesSquare, Sparkles, Video } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { LoginForm } from "@/components/auth/login-form";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign in" };

const HIGHLIGHTS = [
  { icon: Sparkles, text: "Smart matching finds the right person for any topic" },
  { icon: MessagesSquare, text: "Chat, requests and sessions in one place" },
  { icon: Video, text: "Voice and video calls with feedback afterwards" },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; signedOut?: string }> }) {
  const { next, signedOut } = await searchParams;
  const target = next ? safeNextPath(next) : undefined;

  return (
    <main id="main" className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ backgroundImage: "radial-gradient(40rem 24rem at 0% 0%, rgb(255 255 255 / 0.18), transparent 60%), radial-gradient(30rem 20rem at 100% 100%, rgb(255 255 255 / 0.12), transparent 60%)" }}
        />
        <div className="relative flex items-center gap-2.5 text-lg font-semibold">
          <span className="rounded-lg bg-white/15 p-1">
            <LogoMark className="size-8" />
          </span>
          TalkWise
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl leading-tight font-semibold">Learn together.<br />Grow together.</h1>
          <p className="mt-4 text-primary-foreground/80">A peer-learning platform where you find someone who understands what you want to learn, and talk it through.</p>
          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="size-4" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-primary-foreground/70">Semester project · {new Date().getFullYear()}</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 font-semibold lg:hidden">
            <LogoMark className="size-8" />
            <span className="text-lg">TalkWise</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Welcome back. Enter your username and password to continue.</p>

          {signedOut && (
            <p role="status" className="mt-5 flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2.5 text-sm text-success">
              <CheckCircle2 className="size-4" aria-hidden /> You have been signed out.
            </p>
          )}

          <div className="mt-6">
            <LoginForm next={target} />
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <span className="mx-2">·</span>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <span className="mx-2">·</span>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
