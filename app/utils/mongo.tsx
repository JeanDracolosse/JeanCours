import type { ActivityMetricsType, DataSeriesType, DateRange, TrainingLoadDaysType } from "../interfaces";
import { buildWeekFacts, type WeekFacts, type WeekRuns } from "./alerts";
import { toIsoWeek } from "./isoWeek";
import { EMPTY_DAYS } from "./weekSeries";

// Calls the backend API (BACKEND_URL). Throws on any non-2xx answer, with the backend's `detail` as message.
async function fetchApi<T>(path: string, params: URLSearchParams = new URLSearchParams()): Promise<T> {
  const query = params.toString();
  const res = await fetch(`${process.env.BACKEND_URL}${path}${query ? `?${query}` : ""}`);
  if (!res.ok) {
    let detail: unknown = res.statusText;
    try {
      detail = (await res.json()).detail ?? detail;
    } catch {
      // Body is not JSON: keep the status text.
    }
    throw new Error(`${res.status} ${path}: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
  }
  return res.json();
}

/**
 * Optional data: on failure (e.g. a 409 when no heart-rate threshold is stored) log it and use a fallback, so only the
 * matching part of the page stays empty.
 */
export function orFallback<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch((error) => {
    console.error(error);
    return fallback;
  });
}

/**
 * Maps items through an async call with at most `limit` calls running at once, keeping the order.
 * @param limit Concurrent calls, to spare the backend when a page needs one call per week.
 */
export async function mapWithLimit<T, R>(items: T[], limit: number, call: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await call(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Concurrent /metricsByActivity calls of a page.
const RUN_CALLS_AT_ONCE = 8;

function rangeParams(range: DateRange = {}, metricList: string[] = []): URLSearchParams {
  const params = new URLSearchParams();
  if (range.from) params.append("from", range.from);
  if (range.to) params.append("to", range.to);
  metricList.forEach((metric) => params.append("metrics", metric));
  return params;
}

export function getIndex(range?: DateRange): Promise<string[]> {
  return fetchApi("/index", rangeParams(range));
}

export function getMetricSumByWeek(metricList: string[], range?: DateRange): Promise<DataSeriesType> {
  return fetchApi("/metricsSumByWeek", rangeParams(range, metricList));
}

// Throws a 409 error when no heart-rate threshold is stored in the backend.
export function getTrainingLoadByDay(range?: DateRange): Promise<TrainingLoadDaysType> {
  return fetchApi("/trainingLoadByDay", rangeParams(range));
}

export function getMetricByActivity(year: number, week: number, metricList: string[]): Promise<ActivityMetricsType> {
  const params = rangeParams({}, metricList);
  params.append("year", year.toString());
  params.append("week", week.toString());
  return fetchApi("/metricsByActivity", params);
}

/**
 * Fetches and assembles what the alerts need about every week of a span.
 * @param span First Monday to last day; the daily load is optional (empty on failure).
 * @param runMondays Weeks that need each run (longest run, rest days); a week whose runs fail to load only loses those.
 * @param today YYYY-MM-DD.
 */
export async function getWeekFacts(
  span: Required<DateRange>,
  runMondays: string[],
  today: string
): Promise<WeekFacts[]> {
  const [index, sums, daily, runLists] = await Promise.all([
    getIndex(span),
    getMetricSumByWeek(["duration", "elevationGain"], span),
    orFallback(getTrainingLoadByDay(span), EMPTY_DAYS),
    mapWithLimit(runMondays, RUN_CALLS_AT_ONCE, (monday) => {
      const { year, week } = toIsoWeek(monday);
      return orFallback(getMetricByActivity(year, week, ["duration"]), null);
    }),
  ]);
  const runs: Record<string, WeekRuns> = {};
  runMondays.forEach((monday, i) => {
    const list = runLists[i];
    if (list) runs[monday] = { duration: list.duration ?? [], startTimeLocal: list.startTimeLocal };
  });
  return buildWeekFacts(index, sums, daily, runs, today);
}
