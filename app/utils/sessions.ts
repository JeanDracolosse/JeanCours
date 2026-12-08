// The plan's sessions as the pages show them: grouped in blocks, no day attached, short texts.
import type { PlanWeek } from "~/interfaces";
import { formatHoursMinutes } from "./formatters";
import { PLAN, resolveSession, SEASON } from "./plan";

export type SessionKind = "daniels" | "renfo" | "longue" | "footing";

export type SessionItem = { kind: SessionKind; text: string };

// Sessions done together. A dashed block is an estimate (the easy runs left to fit in).
export type SessionBlock = { items: SessionItem[]; dashed?: boolean };

// Rough length of the Daniels session, taken out of the week's hours with the long run.
const DANIELS_HOURS = 1;
// Under this, no easy run card.
const MIN_FOOTING_HOURS = 0.25;

const STRENGTH_SHORT: Record<string, string> = {
  A: "A",
  A_legere: "A légère",
  B: "B",
  B_haut: "B haut",
  mixte: "Mixte",
};

const BIG_LONG_RUNS = new Set(["back_to_back", "nuit", "defi", "marathon", "route_allure_m", "tres_longue"]);
const BIG_HOURS = 9;

const withoutParentheses = (text: string) => text.replace(/\s*\([^)]*\)/g, "");
const withPrimes = (text: string) => text.replace(/(\d)'/g, "$1′");

/**
 * The Daniels session in a few words: "R · 8×200 m récup 200 m trot" → "R · 8×200 m".
 */
export function danielsText(session: string): string {
  const main = withoutParentheses(session.split(", sinon")[0]).replace(/\s+récup.*$/, "");
  return withPrimes(main.trim());
}

/**
 * The long run in a few words: no fuelling, no targeted descent, no parentheses, 2 parts at most.
 * @example "3h15 · 1200 D+ · descente ciblée 10' · 50 g/h" → "3h15 · 1200 D+"
 */
export function longText(description: string): string {
  return withoutParentheses(description)
    .split(" · ")
    .map((part) => part.trim())
    .filter((part) => part && !/g\/h|descente/i.test(part))
    .slice(0, 2)
    .join(" · ");
}

/**
 * The runs of a long-run description in hours: "Back-to-back 2h15 + 1h15" → [2.25, 1.25], "10-12h" → [11].
 * @returns Empty when the description gives no duration (e.g. "30 km route").
 */
export function longRunHours(description: string): number[] {
  const text = withoutParentheses(description);
  return [...text.matchAll(/(\d+)(?:-(\d+))?h(\d{2})?/g)].map(([, from, to, minutes]) => {
    const hours = to ? (Number(from) + Number(to)) / 2 : Number(from);
    return hours + (minutes ? Number(minutes) / 60 : 0);
  });
}

/**
 * Hours left for easy runs: planned hours minus about 1 h of Daniels session minus the long run.
 * @returns null when the long run has no duration or less than 15 min is left.
 */
export function remainingFooting(week: PlanWeek): number | null {
  const long = longRunHours(week.long_description);
  if (long.length === 0) return null;
  const left = week.run_hours - DANIELS_HOURS - long.reduce((sum, hours) => sum + hours, 0);
  return left < MIN_FOOTING_HOURS ? null : left;
}

/**
 * D+ left for easy runs: planned D+ minus the long run's (the Daniels session counts as flat).
 * @returns null when the long run gives no D+ (e.g. a back-to-back) or nothing is left.
 */
export function remainingElevation(week: PlanWeek): number | null {
  const long = [...withoutParentheses(week.long_description).matchAll(/(\d+)\s*D\+/g)].map(([, meters]) =>
    Number(meters)
  );
  if (long.length === 0) return null;
  const left = week.elevation_gain_m - long.reduce((sum, meters) => sum + meters, 0);
  return left > 0 ? left : null;
}

function strengthItem(id: string, phase: string): SessionItem {
  const duration = resolveSession(id, phase)?.duration.replace(/^≈\s*/, "");
  return { kind: "renfo", text: [STRENGTH_SHORT[id] ?? id, duration].filter(Boolean).join(" · ") };
}

const strengthBase = (id: string) => SEASON.strength_session_variants[id]?.base ?? id;

/**
 * The blocks of a plan week: the Daniels session with séance A the same evening (as in the week template), séance B
 * alone, the long run (a back-to-back is one block), then the easy runs left.
 */
export function weekBlocks(week: PlanWeek): SessionBlock[] {
  const sessions = week.strength.sessions;
  // Séance A and its replacements (mixte, A légère) go with the Daniels session.
  const evening = sessions.filter((id) => strengthBase(id) !== "B").map((id) => strengthItem(id, week.strength.phase));
  const separate = sessions.filter((id) => strengthBase(id) === "B").map((id) => strengthItem(id, week.strength.phase));
  const footing = remainingFooting(week);
  const elevation = remainingElevation(week);
  const footingText = [`≈ ${formatHoursMinutes(footing ?? 0, 5)}`, elevation !== null && `${elevation} D+`]
    .filter(Boolean)
    .join(" · ");
  return [
    {
      items: [{ kind: week.quality_type ? "daniels" : "footing", text: danielsText(week.quality_session) }, ...evening],
    },
    ...separate.map((item) => ({ items: [item] })),
    { items: [{ kind: "longue" as const, text: longText(week.long_description) }] },
    ...(footing === null ? [] : [{ items: [{ kind: "footing" as const, text: footingText }], dashed: true }]),
  ];
}

/** A big session of the plan, for « À venir ». */
export type BigSession = { week: number; start: string; item: SessionItem };

/**
 * The next big sessions of the plan: back-to-back, night run, challenge, marathon, 30 km, runs of 9 h or more, VDOT
 * tests.
 * @param afterWeek Plan week number; only later weeks are read.
 * @param count How many to return.
 */
export function bigSessions(afterWeek: number, count = 4): BigSession[] {
  return PLAN.filter((week) => week.week > afterWeek)
    .flatMap((week): BigSession[] => {
      const found: BigSession[] = [];
      if (/^Test/i.test(week.quality_session))
        found.push({
          week: week.week,
          start: week.start,
          item: { kind: "daniels", text: danielsText(week.quality_session) },
        });
      const longest = Math.max(0, ...longRunHours(week.long_description));
      if (BIG_LONG_RUNS.has(week.long_category) || longest >= BIG_HOURS)
        found.push({
          week: week.week,
          start: week.start,
          item: { kind: "longue", text: longText(week.long_description) },
        });
      return found;
    })
    .slice(0, count);
}
