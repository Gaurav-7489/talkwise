import { cn, initials } from "@/lib/utils";

const GRADIENTS: [string, string][] = [
  ["#6366f1", "#8b5cf6"],
  ["#0ea5e9", "#2563eb"],
  ["#f97316", "#e11d48"],
  ["#10b981", "#0d9488"],
  ["#ec4899", "#db2777"],
  ["#f59e0b", "#ea580c"],
  ["#8b5cf6", "#c026d3"],
  ["#14b8a6", "#0284c7"],
  ["#475569", "#1e293b"],
  ["#2563eb", "#4f46e5"],
  ["#22c55e", "#15803d"],
  ["#e11d48", "#9333ea"],
];

const SIZES = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-24 text-3xl",
} as const;

const DOT = {
  xs: "size-2 ring-[1.5px]",
  sm: "size-2.5 ring-2",
  md: "size-3 ring-2",
  lg: "size-3.5 ring-[3px]",
  xl: "size-5 ring-4",
} as const;

export type AvatarSize = keyof typeof SIZES;

export function gradientFor(hue: number) {
  const [a, b] = GRADIENTS[((hue % GRADIENTS.length) + GRADIENTS.length) % GRADIENTS.length]!;
  return `linear-gradient(135deg, ${a}, ${b})`;
}

/** Initials on a per-person gradient: recognisable without loading any image. */
export function PersonAvatar({
  name,
  hue,
  size = "md",
  status,
  className,
}: {
  name: string;
  hue: number;
  size?: AvatarSize;
  status?: "online" | "busy" | "offline";
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn("flex items-center justify-center rounded-full font-semibold tracking-tight text-white select-none", SIZES[size])}
        style={{ backgroundImage: gradientFor(hue) }}
        aria-hidden
      >
        {initials(name)}
      </span>
      {status && (
        <span
          role="img"
          aria-label={status === "online" ? "Online" : status === "busy" ? "Busy" : "Offline"}
          className={cn(
            "absolute right-0 bottom-0 rounded-full ring-surface",
            DOT[size],
            status === "online" ? "bg-success" : status === "busy" ? "bg-warning" : "bg-muted-foreground/50",
          )}
        />
      )}
    </span>
  );
}

export function presenceOf(p: { online: boolean; availability: string }): "online" | "busy" | "offline" {
  if (!p.online) return "offline";
  return p.availability === "busy" ? "busy" : "online";
}

/** A row of overlapping avatars. */
export function AvatarStack({ people, max = 5 }: { people: { id: string; name: string; hue: number }[]; max?: number }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((p) => (
        <PersonAvatar key={p.id} name={p.name} hue={p.hue} size="sm" className="rounded-full ring-2 ring-surface" />
      ))}
      {extra > 0 && (
        <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground ring-2 ring-surface">
          +{extra}
        </span>
      )}
    </div>
  );
}
