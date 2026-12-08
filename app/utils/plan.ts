// Season plans, written by hand: one YAML file per season in app/data/saisons/, and the strength sessions they use,
// shared by every season, in app/data/renfo.yaml.
import { parse } from "yaml";
import type { PlanWeek, RenfoFile, SeasonFile, SeasonPlan, StrengthLibrary } from "~/interfaces";
import { DAY_MS } from "./isoWeek";
import { sortPlans, toSeasonPlan, toStrengthLibrary } from "./planFile";
import renfoFile from "../data/renfo.yaml?raw";

const seasonFiles = import.meta.glob<string>("../data/saisons/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
});

export const RENFO: StrengthLibrary = toStrengthLibrary(parse(renfoFile) as RenfoFile, "renfo.yaml");

// Sorted by race day.
export const PLANS: SeasonPlan[] = sortPlans(
  Object.entries(seasonFiles).map(([path, text]) =>
    toSeasonPlan(parse(text) as SeasonFile, path.split("/").pop() ?? path, RENFO)
  )
);

/**
 * The plan of a season.
 * @param year The race year.
 */
export const planFor = (year: number): SeasonPlan | undefined => PLANS.find((plan) => plan.year === year);

/**
 * Finds the plan week containing a date, in any season.
 * @param date A day, as YYYY-MM-DD or a full ISO date (only the day is read).
 * @returns The plan week, or undefined outside every plan.
 */
export function planWeekFor(date: string): PlanWeek | undefined {
  const day = date.slice(0, 10);
  const plan = PLANS.find((entry) => entry.start <= day && day <= entry.end);
  return plan?.weeks.find((week) => week.start <= day && day <= week.end);
}

/**
 * The plan in progress on a day, or else the next one.
 * @param day YYYY-MM-DD.
 */
export const currentOrNextPlan = (day: string): SeasonPlan | undefined => PLANS.find((plan) => day <= plan.end);

/**
 * Whole days from a day to a race.
 * @param raceDay The race, as YYYY-MM-DD.
 * @param today The day, as YYYY-MM-DD.
 * @returns Days left, negative once the race is past.
 */
export function daysToRace(raceDay: string, today: string): number {
  return Math.round((Date.parse(raceDay) - Date.parse(today.slice(0, 10))) / DAY_MS);
}

/**
 * The plan line under a page title: « S14 / 32 · J-130 ».
 * @param year The season's race year.
 * @param day The day the line is for, YYYY-MM-DD.
 * @returns null when the season has no plan, or the day is neither in it nor before its race.
 */
export function planLine(year: number, day: string): string | null {
  const plan = planFor(year);
  if (!plan) return null;
  const week = plan.weeks.find((entry) => entry.start <= day && day <= entry.end)?.week;
  const days = daysToRace(plan.raceDay, day);
  return [week && `S${week} / ${plan.weeks.length}`, days >= 0 && `J-${days}`].filter(Boolean).join(" · ") || null;
}

// Today in UTC, as YYYY-MM-DD.
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}
