// Season plan, exported from the planning chat as JSON. Re-export the file when the plan changes.
import season from "~/data/saison-2027-complet.json";
import type { PlanWeek, SeasonPlan, SeasonPlanWeek, StrengthExercise } from "~/interfaces";
import { DAY_MS } from "./isoWeek";

export const SEASON = season as unknown as SeasonPlan;

export const RACE_DATE = SEASON.race_day;

function toPlanWeek(week: SeasonPlanWeek): PlanWeek {
  return {
    week: week.week,
    start: week.start,
    end: week.end,
    run_hours: week.run_hours,
    elevation_gain_m: week.elevation_gain_m,
    quality_type: week.quality.type ?? "",
    quality_session: week.quality.session,
    long_description: week.long_run.description,
    strength: week.strength,
  };
}

export const PLAN: PlanWeek[] = SEASON.weeks.map(toPlanWeek);

export const PLAN_START = PLAN[0].start;

// Shock weeks: only red alerts show.
export const isExceptionalWeek = (week: PlanWeek) => SEASON.rules.exceptional_weeks.includes(week.week);

/**
 * Finds the plan week containing a date.
 * @param date A day, as YYYY-MM-DD or a full ISO date (only the day is read).
 * @returns The plan week, or undefined outside the plan.
 */
export function planWeekFor(date: string): PlanWeek | undefined {
  const day = date.slice(0, 10);
  return PLAN.find((week) => week.start <= day && day <= week.end);
}

/**
 * Whole days from a day to the race.
 * @param today The day, as YYYY-MM-DD.
 * @returns Days left, negative once the race is past.
 */
export function daysToRace(today: string): number {
  return Math.round((Date.parse(RACE_DATE) - Date.parse(today.slice(0, 10))) / DAY_MS);
}

/**
 * The plan line under a page title: « S14 / 32 · J-130 ».
 * @param week Plan week number, if any.
 * @param day The day the race countdown starts from, YYYY-MM-DD.
 * @returns null when there is neither a plan week nor a race to come.
 */
export function planLine(week: number | undefined, day: string): string | null {
  const days = daysToRace(day);
  return [week && `S${week} / ${PLAN.length}`, days >= 0 && `J-${days}`].filter(Boolean).join(" · ") || null;
}

// Today in UTC, as YYYY-MM-DD.
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export type ResolvedSession = {
  id: string;
  title: string;
  duration: string;
  exercises: StrengthExercise[];
};

/**
 * A strength session of a phase, variants included (B_haut keeps some blocks, A_legere has fewer sets).
 * @param id Session or variant id, as in `weeks[].strength.sessions`.
 * @param phase Strength phase id (dec-jan, fev-avr, mai-juin).
 */
export function resolveSession(id: string, phase: string): ResolvedSession | undefined {
  const variant = SEASON.strength_session_variants[id];
  const session = SEASON.strength_sessions.find((entry) => entry.id === (variant ? variant.base : id));
  if (!session) return undefined;
  let exercises = session.by_phase[phase] ?? [];
  if (variant?.blocks) exercises = exercises.filter((exercise) => variant.blocks?.includes(exercise.block ?? -1));
  // "3×8/jambe" with a 2-set variant becomes "2×8/jambe".
  const sets = variant?.sets;
  if (sets)
    exercises = exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.replace(/^\d+(?=×)/, String(sets)) }));
  return { id, title: variant?.label ?? session.title, duration: session.duration, exercises };
}
