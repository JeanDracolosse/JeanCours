import type { DateRange, SeasonDashboard, WeekDashboard } from "../interfaces";

// Calls the backend API (BACKEND_URL). Throws on any non-2xx answer, with the backend's `detail` as message.
async function fetchApi<T>(path: string, params: URLSearchParams): Promise<T> {
  const res = await fetch(`${process.env.BACKEND_URL}${path}?${params}`);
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
 * Everything the week page shows from the data.
 * @param monday YYYY-MM-DD, a Monday.
 */
export const getWeekDashboard = (monday: string): Promise<WeekDashboard> =>
  fetchApi("/dashboard/week", new URLSearchParams({ monday }));

/** One value per week of the range, and the metric cards of the last week up to today. */
export const getSeasonDashboard = ({ from, to }: DateRange): Promise<SeasonDashboard> =>
  fetchApi("/dashboard/season", new URLSearchParams({ from, to }));
