// Seasons: a plan's season for the year of its race, calendar years otherwise.
import type { SeasonPlan } from "~/interfaces";
import { addDays, isoWeekRange, toIsoWeek } from "./isoWeek";
import { PLANS } from "./plan";

export type Season = {
  year: number;
  // true when the season has a plan.
  plan: boolean;
  // Monday of the first week and Sunday of the last, YYYY-MM-DD.
  from: string;
  to: string;
};

/**
 * The weeks of a season.
 * @param year A plan's race year gives the plan's weeks; any other year its ISO weeks. Both start after a race of the
 * year before; ISO weeks stop before a plan that starts inside them.
 * @param plans The plans, sorted by race day.
 */
export function seasonFor(year: number, plans: SeasonPlan[] = PLANS): Season {
  const plan = plans.find((entry) => entry.year === year);
  const before = plans.find((entry) => entry.year === year - 1);
  // The weeks between the race of the year before and the plan open the plan's season.
  if (plan) return { year, plan: true, from: before ? addDays(before.end, 1) : plan.start, to: plan.end };
  const lastWeek = toIsoWeek(`${year}-12-28`).week;
  // The weeks after a race, in the race year, open the next season.
  const from = before ? addDays(before.end, 1) : isoWeekRange(year, 1).from;
  const end = isoWeekRange(year, lastWeek).to;
  const next = plans.find((entry) => from < entry.start && entry.start <= end);
  return { year, plan: false, from, to: next ? addDays(next.start, -1) : end };
}

/**
 * The season a day belongs to: its plan, or else the calendar season holding it, or else the next plan (the weeks
 * between a race and the next plan, which open that plan's season).
 * @param today YYYY-MM-DD.
 * @param plans The plans, sorted by race day.
 */
export function currentSeasonYear(today: string, plans: SeasonPlan[] = PLANS): number {
  const plan = plans.find((entry) => entry.start <= today && today <= entry.end);
  if (plan) return plan.year;
  const year = toIsoWeek(today).year;
  const holding = [year, year + 1].find((candidate) => {
    const season = seasonFor(candidate, plans);
    return !season.plan && season.from <= today && today <= season.to;
  });
  return holding ?? plans.find((entry) => entry.start > today)?.year ?? year;
}

// The last season with a plan, so its page can be reached ahead of time.
export const lastPlanYear = (plans: SeasonPlan[] = PLANS) => plans[plans.length - 1]?.year ?? 0;
