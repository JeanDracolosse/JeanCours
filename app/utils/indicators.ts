// Weekly tracking indicators from the season doc ("repères du dimanche"). Pure functions: no fetch, no advice.
import type { Indicator, IndicatorThresholds, MetricValue } from "~/interfaces";

const VOLUME_ABOVE = 0.15;
const VOLUME_BELOW = -0.25;
const CTL_DOWN_WEEKS = 3;

/**
 * Planned amount minus the amount done, never below 0.
 * @param planned Planned amount.
 * @param done Amount done so far.
 * @returns What is left.
 */
export function remaining(planned: number, done: number): number {
  return Math.max(planned - done, 0);
}

/**
 * Hours done against planned hours, as a relative difference.
 * @param doneHours Hours done in the week.
 * @param plannedHours Planned hours.
 * @returns Orange above +15 % or below -25 %.
 */
export function volumeVsPlan(doneHours: number, plannedHours: number): Indicator {
  if (plannedHours <= 0) return { value: null, status: null };
  const value = doneHours / plannedHours - 1;
  return { value, status: value > VOLUME_ABOVE || value < VOLUME_BELOW ? "orange" : "ok" };
}

/**
 * Distance of a week against the average of the 3 weeks before it.
 * @param distances Weekly distances, the week last.
 * @param alert Orange above this ratio (plan rule `km_alert_vs_3wk_avg`, e.g. 0.15 for +15 %).
 * @returns Relative difference.
 */
export function kmVsPrevious3(distances: MetricValue[], alert: number): Indicator {
  if (distances.length < 4) return { value: null, status: null };
  const current = distances[distances.length - 1] ?? 0;
  const previous = distances.slice(-4, -1).map((value) => value ?? 0);
  const average = previous.reduce((sum, value) => sum + value, 0) / previous.length;
  if (average <= 0) return { value: null, status: null };
  const value = current / average - 1;
  return { value, status: value > alert ? "orange" : "ok" };
}

/**
 * Training monotony: mean of the daily loads divided by their standard deviation.
 * @param dailyLoads Daily TSS of one week (rest days at 0).
 * @param alert Orange above this value (plan rule `monotony_alert`).
 * @returns No value under 7 days or when every day has the same load.
 */
export function monotony(dailyLoads: number[], alert: number): Indicator {
  if (dailyLoads.length < 7) return { value: null, status: null };
  const days = dailyLoads.slice(-7);
  const mean = days.reduce((sum, value) => sum + value, 0) / days.length;
  const deviation = Math.sqrt(days.reduce((sum, value) => sum + (value - mean) ** 2, 0) / days.length);
  if (deviation === 0) return { value: null, status: null };
  const value = mean / deviation;
  return { value, status: value > alert ? "orange" : "ok" };
}

/**
 * Days without a run in a week.
 * @param runDays Days with at least one run (YYYY-MM-DD, duplicates allowed).
 * @param days The week's days so far (YYYY-MM-DD).
 * @param minimum Plan rule `rest_days_min`.
 * @param weekOver Only a finished week can be orange: rest days can still come mid-week.
 * @returns Orange when a finished week has fewer rest days than the minimum.
 */
export function restDays(runDays: string[], days: string[], minimum: number, weekOver: boolean): Indicator {
  if (days.length === 0) return { value: null, status: null };
  const ran = new Set(runDays.map((day) => day.slice(0, 10)));
  const value = days.filter((day) => !ran.has(day)).length;
  return { value, status: weekOver ? (value < minimum ? "orange" : "ok") : null };
}

/**
 * Change of a total against a reference (previous week, 4-week average).
 * @returns The relative difference, or null without a reference.
 */
export function versus(value: number, reference: number | null): number | null {
  return reference === null || reference <= 0 ? null : value / reference - 1;
}

/**
 * Fitness (CTL) trend: orange when it went down 3 weeks in a row, light weeks skipped.
 * @param ctl End-of-week CTL, the week last.
 * @param lightWeeks Same length as `ctl`: true for light weeks, which neither count nor break the streak.
 * @returns The week's CTL change, orange on a 3-week drop.
 */
export function ctlTrend(ctl: MetricValue[], lightWeeks: boolean[]): Indicator {
  const last = ctl.length - 1;
  if (last < 1 || ctl[last] === null || ctl[last - 1] === null) return { value: null, status: null };
  let streak = 0;
  for (let i = last; i >= 1 && streak < CTL_DOWN_WEEKS; i--) {
    if (lightWeeks[i]) continue;
    const current = ctl[i];
    const previous = ctl[i - 1];
    if (current === null || previous === null || current >= previous) break;
    streak++;
  }
  return {
    value: (ctl[last] as number) - (ctl[last - 1] as number),
    status: streak >= CTL_DOWN_WEEKS ? "orange" : "ok",
  };
}

/**
 * Freshness (TSB) level.
 * @param tsb TSB at the end of the week.
 * @param exceptionalWeek Exceptional weeks are never orange.
 * @param thresholds Orange below `tsbOrangeBelow` when set.
 */
export function tsbLevel(tsb: MetricValue, exceptionalWeek: boolean, thresholds: IndicatorThresholds): Indicator {
  if (tsb === null) return { value: null, status: null };
  const limit = thresholds.tsbOrangeBelow;
  if (limit === undefined) return { value: tsb, status: null };
  return { value: tsb, status: !exceptionalWeek && tsb < limit ? "orange" : "ok" };
}

/**
 * Reads the optional thresholds from the server environment.
 * @param env Usually `process.env`.
 */
export function readThresholds(env: Record<string, string | undefined>): IndicatorThresholds {
  const toNumber = (value?: string) =>
    value === undefined || value === "" || isNaN(Number(value)) ? undefined : Number(value);
  return { tsbOrangeBelow: toNumber(env.TSB_ORANGE_BELOW) };
}
