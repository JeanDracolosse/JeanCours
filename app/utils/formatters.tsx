// Display formats (French). Backend dates are local times without offset: they are read and shown in UTC.

// A day alone ("2026-12-07") gets a midnight time: "2026-12-07Z" is not valid ISO and some engines reject it.
function toUtc(value: string): number {
  if (/[zZ]|[+-]\d\d:\d\d$/.test(value)) return Date.parse(value);
  return Date.parse(value.length === 10 ? `${value}T00:00:00Z` : `${value.slice(0, 19)}Z`);
}

// "7 déc."
export function shortDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(toUtc(value));
}

const MONTH_DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

// "7 décembre"
export const monthDate = (value: string) => MONTH_DATE.format(toUtc(value));

/**
 * Hours as "2 h 45", "3 h" or "0 h 45".
 * @param step Rounding, in minutes.
 */
export function formatHoursMinutes(hours: number, step = 1): string {
  const minutes = Math.round((hours * 60) / step) * step;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}

// Meters with French grouping: 1500 → "1 500 m".
export const formatMeters = (meters: number) => `${Math.round(meters).toLocaleString("fr-FR")} m`;
