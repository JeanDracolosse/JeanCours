// Days of one ISO week (Monday to Sunday), and the daily load grouped by week.
import type { MetricValue, TrainingLoadDaysType, TrainingLoadWeeksType } from "~/interfaces";
import { addDays } from "./isoWeek";

export const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

// Day initials for the x axis, Monday first.
export const DAY_INITIALS = DAY_NAMES.map((name) => name.charAt(0));

export const EMPTY_DAYS: TrainingLoadDaysType = { date: [], tss: [], ctl: [], atl: [], tsb: [] };

/**
 * The 7 days of a week.
 * @param monday YYYY-MM-DD.
 * @returns YYYY-MM-DD, Monday first.
 */
export function weekDays(monday: string): string[] {
  return DAY_NAMES.map((_, i) => addDays(monday, i));
}

/**
 * Puts daily values on the week's days: null for days without a value (future days).
 * @param days From `weekDays`.
 * @param dates Dates of `values` (only the day is read).
 */
export function onDays(days: string[], dates: string[], values: MetricValue[]): MetricValue[] {
  const byDay = new Map(dates.map((date, i) => [date.slice(0, 10), values[i]]));
  return days.map((day) => byDay.get(day) ?? null);
}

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

/**
 * Weekly training load from the daily load, as the backend's /trainingLoad computes it: TSS summed over the week,
 * CTL / ATL / TSB on the week's last known day, null for weeks without days.
 * @param mondays ISO Mondays (full ISO dates are cut to their day).
 */
export function weeklyLoad(mondays: string[], daily: TrainingLoadDaysType): TrainingLoadWeeksType {
  const weeks = mondays.map((monday) => daysBetween(daily, monday.slice(0, 10), addDays(monday, 6)));
  const last = (values: number[]) => (values.length ? values[values.length - 1] : null);
  return {
    tss: weeks.map((week) => (week.date.length ? week.tss.reduce((total, value) => total + value, 0) : null)),
    ctl: weeks.map((week) => last(week.ctl)),
    atl: weeks.map((week) => last(week.atl)),
    tsb: weeks.map((week) => last(week.tsb)),
  };
}
