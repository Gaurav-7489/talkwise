import Link from "next/link";
import { CheckCircle2, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/shared/user-avatar";
import { RatingBadge } from "@/components/shared/rating";
import { RequestSessionDialog, type TeachTopic } from "@/components/requests/request-session-dialog";
import { SKILL_LABEL, type SkillLevel } from "@/lib/constants";

export type HelperCardData = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  availability: string;
  is_online: boolean;
  rating_avg: number | null;
  rating_count: number;
  helped_sessions_count: number;
  languages: string[];
  teach_topics: { topic_id: string; name: string; skill_level: string }[];
};

export function HelperCard({ helper, highlightTopicId }: { helper: HelperCardData; highlightTopicId?: string }) {
  const available = helper.availability === "available";
  const topics: TeachTopic[] = helper.teach_topics;
  const shown = [...topics].sort((a, b) => Number(b.topic_id === highlightTopicId) - Number(a.topic_id === highlightTopicId));
  return (
    <article className="flex flex-col rounded-lg border bg-surface p-4" aria-labelledby={`helper-${helper.id}`}>
      <div className="flex items-start gap-3">
        <UserAvatar name={helper.display_name} src={helper.avatar_url} className="size-11" online={helper.is_online} />
        <div className="min-w-0 flex-1">
          <h3 id={`helper-${helper.id}`} className="truncate font-semibold">
            {helper.display_name}
          </h3>
          <p className="truncate text-sm text-muted-foreground">@{helper.username}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          {available ? <CheckCircle2 className="size-3.5 text-success" aria-hidden /> : <MinusCircle className="size-3.5" aria-hidden />}
          {available ? "Available" : "Unavailable"}
        </span>
      </div>

      {helper.bio && <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{helper.bio}</p>}

      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Teaches">
        {shown.slice(0, 4).map((t) => (
          <li key={t.topic_id}>
            <Badge variant={t.topic_id === highlightTopicId ? "default" : "secondary"}>
              {t.name}
              <span className="opacity-70">· {SKILL_LABEL[t.skill_level as SkillLevel]}</span>
            </Badge>
          </li>
        ))}
        {shown.length > 4 && (
          <li>
            <Badge variant="outline">+{shown.length - 4} more</Badge>
          </li>
        )}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <RatingBadge avg={helper.rating_avg} count={helper.rating_count} />
        <span className="text-muted-foreground">
          {helper.helped_sessions_count} {helper.helped_sessions_count === 1 ? "session" : "sessions"} helped
        </span>
      </div>
      {helper.languages.length > 0 && (
        <p className="mt-1 truncate text-xs text-muted-foreground">Speaks {helper.languages.join(", ")}</p>
      )}

      <div className="mt-4 flex gap-2 border-t pt-4">
        <Button asChild variant="outline" size="sm" className="flex-1">
          <Link href={`/u/${helper.username}`}>View profile</Link>
        </Button>
        <RequestSessionDialog
          helper={{ id: helper.id, display_name: helper.display_name }}
          topics={topics}
          defaultTopicId={highlightTopicId}
          helperAvailable={available}
        />
      </div>
    </article>
  );
}
