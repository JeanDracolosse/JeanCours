// What the pages pick from the backend's metrics. No text is built here: labels and values keep their `display`.
import type { Level, Metric, PlanWeek, SeasonDashboard, ThresholdLine } from "~/interfaces";

const RANK = { red: 0, orange: 1 } as const;

/** The metrics in alert, red first, in the backend's order within a level. */
export const activeAlerts = (metrics: Metric[]): Metric[] =>
  metrics
    .filter((metric) => metric.level === "red" || metric.level === "orange")
    .sort((a, b) => RANK[a.level as keyof typeof RANK] - RANK[b.level as keyof typeof RANK]);

/** The threshold line a metric in alert has passed, for its « seuil … » badge. */
export const activeThreshold = (metric: Metric): ThresholdLine | undefined =>
  metric.level === "ok" || metric.level === null
    ? undefined
    : metric.thresholds.find((line) => line.level === metric.level);

export type Amount = { hours: number; dplus: number };

export type WeekBar = { monday: string; planned: number | null; done: number | null };

/**
 * One bar pair per week of the season: every plan week, weeks to come included, and every week with data.
 * @param done The backend's weeks and hours, null for a season still to come.
 */
export function weekBars(
  plan: Pick<PlanWeek, "start" | "run_hours">[],
  done: Pick<SeasonDashboard, "weeks" | "hours"> | null
): WeekBar[] {
  const planned = new Map(plan.map((week) => [week.start, week.run_hours]));
  const hours = new Map(done?.weeks.map((monday, i) => [monday, done.hours[i].value]));
  const mondays = [...new Set([...hours.keys(), ...planned.keys()])].sort();
  return mondays.map((monday) => ({ monday, planned: planned.get(monday) ?? null, done: hours.get(monday) ?? null }));
}

// How far over a shock week's plan its hours and D+ may go and stay « prévu ».
export const SHOCK_MARGIN = 0.1;
// The metrics a shock week may excuse, by amount.
const SHOCK_METRICS: Record<string, keyof Amount> = { hours: "hours", dplus: "dplus" };

/**
 * Hours and D+ of a shock week: orange or red becomes « planned » while done stays within SHOCK_MARGIN over the plan.
 * The only level the front judges: the backend has no plan.
 * @param plans Each shock week's plan, by Monday.
 * @param done What each week did, by Monday.
 * @param shown Monday of the week the cards show.
 */
export function withShockWeeks(
  metrics: Metric[],
  plans: Map<string, Amount>,
  done: Map<string, Amount>,
  shown: string
): Metric[] {
  const levelOf = (key: keyof Amount, monday: string, level: Level | null): Level | null => {
    const plan = plans.get(monday);
    const did = done.get(monday);
    const excused = plan && did && did[key] <= plan[key] * (1 + SHOCK_MARGIN);
    return excused && (level === "orange" || level === "red") ? "planned" : level;
  };
  return metrics.map((metric) => {
    const key = SHOCK_METRICS[metric.id];
    if (!key) return metric;
    return {
      ...metric,
      level: levelOf(key, shown, metric.level),
      series: metric.series.map((point) => ({ ...point, level: levelOf(key, point.x, point.level) })),
    };
  });
}

/**
 * What is left of the week's plan.
 * @param ticked The sessions ticked on the page: counted as done.
 */
export function remaining(plan: Amount, done: Amount, ticked: Amount[] = []): Amount {
  const tickedSum = (key: keyof Amount) => ticked.reduce((total, session) => total + session[key], 0);
  const left = (key: keyof Amount) => Math.max(0, plan[key] - done[key] - tickedSum(key));
  return { hours: left("hours"), dplus: left("dplus") };
}
