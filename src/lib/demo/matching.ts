import type { CommunicationMethod, Me, Person, SkillLevel } from "./types";

const LEVEL_RANK: Record<SkillLevel, number> = { beginner: 1, intermediate: 2, advanced: 3 };

export type MatchCriteria = {
  topicId: string;
  level: SkillLevel;
  method?: CommunicationMethod | "any";
  onlineOnly?: boolean;
};

export type MatchResult = {
  person: Person;
  score: number;
  helperLevel: SkillLevel;
  reasons: string[];
  sharedLanguages: string[];
};

/**
 * Rule-based matching, the same rules the database version used:
 * a helper must teach the topic at or above the requested level, then is ranked
 * on rating, availability, shared languages, method, responsiveness and experience.
 */
export function findMatches(
  people: Person[],
  me: Pick<Me, "languages">,
  criteria: MatchCriteria,
  blocked: string[] = [],
): MatchResult[] {
  const results: MatchResult[] = [];
  for (const person of people) {
    if (person.status !== "active" || blocked.includes(person.id)) continue;
    const teach = person.teaches.find((t) => t.topicId === criteria.topicId);
    if (!teach) continue;
    if (LEVEL_RANK[teach.level] < LEVEL_RANK[criteria.level]) continue;
    if (criteria.onlineOnly && !person.online) continue;
    if (criteria.method && criteria.method !== "any" && !person.methods.includes(criteria.method)) continue;

    const shared = person.languages.filter((l) => me.languages.includes(l));
    let points = 0;
    points += teach.level === "advanced" ? 25 : 15; // up to 25
    points += Math.max(0, person.rating - 3) * 12.5; // up to 25
    points += person.online ? (person.availability === "available" ? 20 : 12) : person.availability === "away" ? 0 : 5; // up to 20
    points += Math.min(10, shared.length * 5); // up to 10
    points += Math.max(0, 10 - person.responseMins / 12); // up to 10
    points += Math.min(10, person.sessionsHelped / 10); // up to 10
    const score = Math.round(Math.min(100, points));

    const reasons = [
      `Teaches at ${teach.level} level`,
      person.online ? (person.availability === "available" ? "Online and available now" : "Online, currently busy") : "Offline right now",
      `${person.rating.toFixed(1)} rating from ${person.ratingCount} reviews`,
      shared.length > 0 ? `Speaks ${shared.slice(0, 2).join(" and ")}` : "No shared language listed",
      `Usually replies in ${formatResponse(person.responseMins)}`,
    ];
    results.push({ person, score, helperLevel: teach.level, reasons, sharedLanguages: shared });
  }
  return results.sort((a, b) => b.score - a.score || b.person.rating - a.person.rating);
}

export function formatResponse(mins: number) {
  if (mins < 60) return `${mins} min`;
  const h = Math.round(mins / 60);
  return `${h} hour${h === 1 ? "" : "s"}`;
}
