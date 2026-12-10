import Link from "next/link";
import { cn } from "@/lib/utils";

/** TalkWise mark: two overlapping speech bubbles. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M9 10.5c0-1.4 1.1-2.5 2.5-2.5h7c1.4 0 2.5 1.1 2.5 2.5v4c0 1.4-1.1 2.5-2.5 2.5H14l-3 2.5V17h0c-1.1-.2-2-1.2-2-2.5v-4Z"
        fill="#fff"
      />
      <path
        d="M23 13.2v4.3c0 1.3-.9 2.3-2 2.5V22l-2.8-2h-3.7c-.9 0-1.6-.4-2.1-1.1"
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".75"
      />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span className="text-[17px]">TalkWise</span>
    </Link>
  );
}
