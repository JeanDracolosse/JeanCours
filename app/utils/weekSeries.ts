// Daily training load helpers.
import type { TrainingLoadDaysType } from "~/interfaces";

export const EMPTY_DAYS: TrainingLoadDaysType = { date: [], tss: [], ctl: [], atl: [], tsb: [] };

/**
 * The daily load of the days between two dates (inclusive).
 * @param from First day, YYYY-MM-DD.
 * @param to Last day, YYYY-MM-DD.
 */
export function daysBetween(daily: TrainingLoadDaysType, from: string, to: string): TrainingLoadDaysType {
  const kept = daily.date.flatMap((date, i) => (date.slice(0, 10) >= from && date.slice(0, 10) <= to ? [i] : []));
  return {
    date: kept.map((i) => daily.date[i]),
    tss: kept.map((i) => daily.tss[i]),
    ctl: kept.map((i) => daily.ctl[i]),
    atl: kept.map((i) => daily.atl[i]),
    tsb: kept.map((i) => daily.tsb[i]),
  };
}
