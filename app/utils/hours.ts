/**
 * Hours as "2 h 45", "3 h" or "0 h 45", like the backend's display: only for amounts the front computes (plan totals,
 * what is left of the week).
 */
export function formatHoursMinutes(hours: number): string {
  const minutes = Math.round(hours * 60);
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}
