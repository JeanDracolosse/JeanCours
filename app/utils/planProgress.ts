// Matches weeks with the backend's weekly and daily data, and computes the tracking indicators per week.
import type {
  DataSeriesType,
  Indicator,
  IndicatorThresholds,
  PlanWeek,
  TrainingLoadDaysType,
  TrainingLoadWeeksType,
} from "~/interfaces";
import { ctlTrend, kmVsPrevious3, monotony, restDays, tsbLevel, volumeVsPlan } from "./indicators";
import { addDays } from "./isoWeek";
import { isExceptionalWeek, isLightWeek, PLAN, planWeekFor, RULES } from "./plan";
import { daysBetween } from "./weekSeries";

export type WeekProgress = {
  start: string;
  end: string;
  // Only for weeks of the season plan.
  plan?: PlanWeek;
  // undefined for weeks the backend has no data for yet (future weeks).
  doneHours?: number;
  doneElevation?: number;
  volume: Indicator;
  ctl: Indicator;
  tsb: Indicator;
  monotony: Indicator;
  km: Indicator;
  rest: Indicator;
};

export type PlanWeekProgress = WeekProgress & { plan: PlanWeek };

// The backend data the indicators are computed from.
export type WeeklyData = {
  // Weekly index from /index (ISO Mondays), aligned with `sums` and `load`.
  index: string[];
  // Weekly sums with `duration` (s), `distance` (m) and `elevationGain` (m).
  sums: DataSeriesType;
  // Weekly training load (empty arrays without a heart-rate threshold).
  load: TrainingLoadWeeksType;
  // Daily training load covering the same weeks, for monotony and rest days.
  daily: TrainingLoadDaysType;
  thresholds: IndicatorThresholds;
};

const NONE: Indicator = { value: null, status: null };

// Indicators of the week at position `i` of the index. Volume is compared with the plan only for plan weeks.
function weekAt(i: number, data: WeeklyData, lightWeeks: boolean[]): WeekProgress {
  const { index, sums, load, daily, thresholds } = data;
  const start = index[i].slice(0, 10);
  const end = addDays(start, 6);
  const plan = planWeekFor(start);
  const days = daysBetween(daily, start, end);
  const doneHours = (sums.duration?.[i] ?? 0) / 3600;
  return {
    start,
    end,
    plan,
    doneHours,
    doneElevation: sums.elevationGain?.[i] ?? 0,
    volume: plan ? volumeVsPlan(doneHours, plan.run_hours) : NONE,
    ctl: load.ctl.length > i ? ctlTrend(load.ctl.slice(0, i + 1), lightWeeks.slice(0, i + 1)) : NONE,
    tsb: tsbLevel(load.tsb[i] ?? null, plan !== undefined && isExceptionalWeek(plan), thresholds),
    monotony: monotony(days.tss, RULES.monotony_alert),
    km: i >= 3 ? kmVsPrevious3((sums.distance ?? []).slice(i - 3, i + 1), RULES.km_alert_vs_3wk_avg) : NONE,
    // A day with no TSS counts as a rest day (a run without heart rate too); a week is over with its 7 days.
    rest: restDays(
      days.date.filter((_, d) => days.tss[d] > 0),
      days.date.map((date) => date.slice(0, 10)),
      RULES.rest_days_min,
      days.date.length === 7
    ),
  };
}

/**
 * The indicators of every week of the index, computed once.
 * @param data Backend data, aligned with `data.index`.
 */
export function weeklyProgress(data: WeeklyData): WeekProgress[] {
  const lightWeeks = data.index.map((date) => {
    const week = planWeekFor(date);
    return week !== undefined && isLightWeek(week);
  });
  return data.index.map((_, i) => weekAt(i, data, lightWeeks));
}

/**
 * One entry per plan week. Weeks the backend has no data for yet (future weeks) only carry the plan.
 * @param weeks From `weeklyProgress`.
 */
export function planProgress(weeks: WeekProgress[]): PlanWeekProgress[] {
  const byStart = new Map(weeks.map((week) => [week.start, week]));
  return PLAN.map((plan) => {
    const week = byStart.get(plan.start);
    return week
      ? { ...week, plan }
      : {
          start: plan.start,
          end: plan.end,
          plan,
          volume: NONE,
          ctl: NONE,
          tsb: NONE,
          monotony: NONE,
          km: NONE,
          rest: NONE,
        };
  });
}

/**
 * Finished weeks (Sunday included) from a given Monday, latest first, plan or not.
 * @param weeks From `weeklyProgress`.
 * @param from First Monday to show, YYYY-MM-DD.
 * @param today YYYY-MM-DD.
 */
export function finishedWeeks(weeks: WeekProgress[], from: string, today: string): WeekProgress[] {
  return weeks.filter((week) => week.start >= from && week.end <= today).reverse();
}
