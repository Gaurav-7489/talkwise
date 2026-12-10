"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FlaskConical, MessageSquareText, Phone, Star, Video, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { METHOD_LABEL, SKILL_LABEL, type CommunicationMethod, type SkillLevel } from "@/lib/constants";

/** Marks anything that is simulated in this demo. */
export function SimulatedBadge({ label = "Simulated", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-dashed border-warning/50 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-soft-foreground",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden />
      {label}
    </span>
  );
}

export const METHOD_ICON: Record<CommunicationMethod, LucideIcon> = { chat: MessageSquareText, voice: Phone, video: Video };

export function MethodLabel({ method, className }: { method: CommunicationMethod; className?: string }) {
  const Icon = METHOD_ICON[method];
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <Icon className="size-3.5" aria-hidden />
      {METHOD_LABEL[method]}
    </span>
  );
}

const LEVEL_VARIANT: Record<SkillLevel, "secondary" | "default" | "success"> = {
  beginner: "secondary",
  intermediate: "default",
  advanced: "success",
};

export function LevelBadge({ level, className }: { level: SkillLevel; className?: string }) {
  return (
    <Badge variant={LEVEL_VARIANT[level]} className={className}>
      {SKILL_LABEL[level]}
    </Badge>
  );
}

export function TopicChip({ name, slug, level, className }: { name: string; slug?: string; level?: SkillLevel; className?: string }) {
  const body = (
    <>
      {name}
      {level && <span className="text-muted-foreground">· {SKILL_LABEL[level]}</span>}
    </>
  );
  const cls = cn(
    "inline-flex items-center gap-1 rounded-full border bg-surface px-2.5 py-1 text-xs font-medium transition-colors",
    slug && "hover:border-primary/40 hover:bg-primary-soft hover:text-primary-soft-foreground",
    className,
  );
  return slug ? (
    <Link href={`/discover?topic=${slug}`} className={cls}>
      {body}
    </Link>
  ) : (
    <span className={cls}>{body}</span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("size-3.5", i <= Math.round(value) ? "fill-warning text-warning" : "text-muted-foreground/40")} aria-hidden />
      ))}
    </span>
  );
}

export function Rating({ value, count, className }: { value: number; count: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-3.5 fill-warning text-warning" aria-hidden />
      <span className="font-medium tabular-nums">{value.toFixed(1)}</span>
      <span className="text-muted-foreground">({count})</span>
    </span>
  );
}

/** Fades and lifts children in on mount. */
export function FadeIn({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SectionTitle({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 p-5 pb-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: "primary" | "success" | "warning" | "violet";
}) {
  const tones = {
    primary: "bg-primary-soft text-primary-soft-foreground",
    success: "bg-success-soft text-success-soft-foreground",
    warning: "bg-warning-soft text-warning-soft-foreground",
    violet: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  };
  return (
    <div className="rounded-xl border bg-surface p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className={cn("flex size-9 items-center justify-center rounded-lg", tones[tone])}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
