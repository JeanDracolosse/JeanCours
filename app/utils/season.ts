// Seasons: the plan's season for the year of its race, calendar years otherwise.
import { addDays, isoWeekRange, toIsoWeek } from "./isoWeek";
import { PLAN, PLAN_START, RACE_DATE } from "./plan";

export const PLAN_YEAR = Number(RACE_DATE.slice(0, 4));

export type Season = {
  year: number;
  // true when the season is the plan's.
  plan: boolean;
  // Monday of the first week and Sunday of the last, YYYY-MM-DD.
  from: string;
  to: string;
};

/**
 * The weeks of a season.
 * @param year The plan's race year gives the plan's weeks; any other year its ISO weeks, stopped before the plan starts.
 */
export function seasonFor(year: number): Season {
  if (year === PLAN_YEAR) return { year, plan: true, from: PLAN_START, to: PLAN[PLAN.length - 1].end };
  const lastWeek = toIsoWeek(`${year}-12-28`).week;
  const from = isoWeekRange(year, 1).from;
  const end = isoWeekRange(year, lastWeek).to;
  const to = from < PLAN_START && end >= PLAN_START ? addDays(PLAN_START, -1) : end;
  return { year, plan: false, from, to };
}

/**
 * The season a day belongs to.
 * @param today YYYY-MM-DD.
 */
export function currentSeasonYear(today: string): number {
  const plan = seasonFor(PLAN_YEAR);
  if (today >= plan.from && today <= plan.to) return PLAN_YEAR;
  return toIsoWeek(today).year;
}
