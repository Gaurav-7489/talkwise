import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, initials } from "@/lib/utils";

export function UserAvatar({
  name,
  src,
  className,
  online,
}: {
  name: string | null | undefined;
  src?: string | null;
  className?: string;
  online?: boolean;
}) {
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar className={className}>
        {src && <AvatarImage src={src} alt="" />}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      {online !== undefined && (
        <span
          className={cn(
            "absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-surface",
            online ? "bg-success" : "bg-muted-foreground/40",
          )}
          aria-label={online ? "Online" : "Offline"}
          role="img"
        />
      )}
    </span>
  );
}
