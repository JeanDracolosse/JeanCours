// Seasons: the plan's season for the year of its race, calendar years otherwise.
import { addDays, isoWeekRange, toIsoWeek } from "./isoWeek";
import { PLAN, PLAN_START, RACE_DATE } from "./plan";

export const PLAN_YEAR = Number(RACE_DATE.slice(0, 4));
const PLAN_END = PLAN[PLAN.length - 1].end;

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
  if (year === PLAN_YEAR) return { year, plan: true, from: PLAN_START, to: PLAN_END };
  const lastWeek = toIsoWeek(`${year}-12-28`).week;
  const start = isoWeekRange(year, 1).from;
  const end = isoWeekRange(year, lastWeek).to;
  // The weeks after the race, in the race year, open the next season.
  const from = year === PLAN_YEAR + 1 ? addDays(PLAN_END, 1) : start;
  const to = start < PLAN_START && end >= PLAN_START ? addDays(PLAN_START, -1) : end;
  return { year, plan: false, from, to };
}

/**
 * The season a day belongs to.
 * @param today YYYY-MM-DD.
 */
export function currentSeasonYear(today: string): number {
  if (today >= PLAN_START && today <= PLAN_END) return PLAN_YEAR;
  const year = toIsoWeek(today).year;
  return year === PLAN_YEAR && today > PLAN_END ? PLAN_YEAR + 1 : year;
}
