// What the pages pick from the backend's metrics. No text is built here: labels and values keep their `display`.
import type { Metric, ThresholdLine } from "~/interfaces";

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

/**
 * What is left of the week's plan.
 * @param longRun The long run, once ticked on the page: counted as done.
 */
export function remaining(plan: Amount, done: Amount, longRun?: Amount): Amount {
  const left = (key: keyof Amount) => Math.max(0, plan[key] - done[key] - (longRun?.[key] ?? 0));
  return { hours: left("hours"), dplus: left("dplus") };
}
