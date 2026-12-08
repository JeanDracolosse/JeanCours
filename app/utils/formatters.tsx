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

// "lundi 7 décembre 2026"
export function longDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeZone: "UTC" }).format(toUtc(value));
}

const DAY_DATE = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", timeZone: "UTC" });
const SHORT_DAY_DATE = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", timeZone: "UTC" });
const MONTH_DATE = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// "lundi 7"
export const dayDate = (value: string) => DAY_DATE.format(toUtc(value));

// "lun. 7"
export const shortDayDate = (value: string) => SHORT_DAY_DATE.format(toUtc(value));

// "7 décembre 2026"
export const monthDate = (value: string) => MONTH_DATE.format(toUtc(value));

// Seconds as "12h05", or "45min" under an hour.
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}min`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
}

// Hours as "6h", "2h30" or "45min".
export function formatHours(hours: number): string {
  if (hours > 0 && hours < 1) return formatDuration(hours * 3600);
  const minutes = Math.round(hours * 60);
  return minutes % 60 === 0 ? `${minutes / 60}h` : formatDuration(minutes * 60);
}

// One decimal at most, French separator: 2.345 → "2,3".
export function formatNumber(value: number): string {
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

// A ratio as a signed percentage: 0.12 → "+12 %".
export function formatSignedPercent(ratio: number): string {
  const percent = Math.round(ratio * 100);
  return `${percent > 0 ? "+" : ""}${percent} %`;
}

// A number with a sign and one decimal: 2.345 → "+2,3".
export function formatSigned(value: number): string {
  return `${value > 0 ? "+" : ""}${formatNumber(value)}`;
}

export const formatInteger = (value: number) => String(Math.round(value));
export const formatKm = (km: number) => `${formatNumber(km)} km`;
export const formatMeters = (meters: number) => `${Math.round(meters)} m`;
export const formatBpm = (bpm: number) => `${Math.round(bpm)} bpm`;

// Minutes per km, from a pace already in min/km: 5.5 → "5:30/km".
export function formatPace(minutesPerKm: number): string {
  const seconds = Math.round(minutesPerKm * 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}/km`;
}
