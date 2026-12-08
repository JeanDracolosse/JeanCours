// Season plan, exported from the planning chat as JSON. Re-export the file when the plan changes.
import season from "~/data/saison-2027-complet.json";
import type { PlanWeek, SeasonPlan, SeasonPlanWeek, StrengthExercise } from "~/interfaces";
import { DAY_MS } from "./isoWeek";
import { DAY_NAMES } from "./weekSeries";

export const SEASON = season as unknown as SeasonPlan;

export const RACE_DATE = SEASON.race_day;
export const RULES = SEASON.rules;

const LONG_LABELS: Record<string, string> = {
  longue: "Longue",
  courte: "Courte",
  back_to_back: "Back-to-back",
  defi: "Défi",
  nuit: "Nuit",
  route_allure_m: "Route à allure M",
  marathon: "Marathon",
  tres_longue: "Très longue",
  jour_j: "Jour J",
};

// Weeks with less load on purpose: marked on the charts and left out of the fitness trend.
const LIGHT_WEEK_TYPES = new Set(["legere", "recup", "affutage", "jour_j"]);

function toPlanWeek(week: SeasonPlanWeek): PlanWeek {
  return {
    week: week.week,
    start: week.start,
    end: week.end,
    week_type: week.week_type,
    week_type_label: week.week_type_label,
    run_hours: week.run_hours,
    elevation_gain_m: week.elevation_gain_m,
    quality_type: week.quality.type ?? "",
    quality_session: week.quality.session,
    long_category: week.long_run.category,
    long_description: week.long_run.description,
    strength: week.strength,
  };
}

export const PLAN: PlanWeek[] = SEASON.weeks.map(toPlanWeek);

export const PLAN_START = PLAN[0].start;

export const longLabel = (category: string) => LONG_LABELS[category] ?? category;
export const isLightWeek = (week: PlanWeek) => LIGHT_WEEK_TYPES.has(week.week_type);
export const isExceptionalWeek = (week: PlanWeek) => RULES.exceptional_weeks.includes(week.week);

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

// Today in UTC, as YYYY-MM-DD.
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

// Short names for the week page; the Renfo page has the full titles.
const STRENGTH_SHORT: Record<string, string> = {
  A: "Séance A",
  A_legere: "Séance A légère",
  B: "Séance B",
  B_haut: "Séance B haut du corps",
  mixte: "Mixte léger",
};

const TEMPLATE_DAYS = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"] as const;

/**
 * The day the week template gives to a session, e.g. /Daniels/ → "Mardi".
 * @param pattern Matched against each day of `weekly_template`, Monday first.
 */
function templateDay(pattern: RegExp): string {
  const i = TEMPLATE_DAYS.findIndex((day) => pattern.test(SEASON.weekly_template[day]));
  return i === -1 ? "" : DAY_NAMES[i];
}

/** One specific session of a week: the Daniels session, the long run or a big strength session. */
export type WeekSession = {
  kind: "daniels" | "long" | "strength";
  title: string;
  detail: string;
  day: string;
  // Strength only: the base session id to link to on the Renfo page.
  strengthId?: string;
};

/**
 * The specific sessions of a plan week, placed on the days of the week template (Daniels and séance A on Daniels day,
 * séance B on its day, the long run on Sunday, or Saturday and Sunday for a back-to-back).
 * @param week A plan week.
 */
export function weekSessions(week: PlanWeek): WeekSession[] {
  const longDay =
    week.long_category === "back_to_back"
      ? "Samedi et dimanche"
      : week.long_category === "jour_j"
        ? ""
        : templateDay(/Longue/);
  const strength = week.strength.sessions.map((id): WeekSession => {
    const base = SEASON.strength_session_variants[id]?.base ?? id;
    const session = resolveSession(id, week.strength.phase);
    return {
      kind: "strength",
      title: STRENGTH_SHORT[id] ?? id,
      detail: session ? `${session.duration} · ${session.exercises.length} exercices` : "",
      // Mixte léger replaces séance A on its day.
      day: templateDay(base === "B" ? /séance B/i : /séance A/i),
      strengthId: base,
    };
  });
  return [
    {
      kind: "daniels" as const,
      // Light weeks have no Daniels session, only an easy one.
      title: week.quality_type ? `Séance Daniels ${week.quality_type}` : "Séance de la semaine",
      detail: week.quality_session,
      day: templateDay(/Daniels/),
    },
    ...strength,
    { kind: "long" as const, title: longLabel(week.long_category), detail: week.long_description, day: longDay },
  ];
}

export type ResolvedSession = {
  id: string;
  title: string;
  when: string;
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
  return { id, title: variant?.label ?? session.title, when: session.when, duration: session.duration, exercises };
}
