// Load alerts of a week (pure functions, no fetch). Thresholds come from .env, with the defaults below.
import type { DataSeriesType, MetricValue, TrainingLoadDaysType } from "~/interfaces";
import { addDays } from "./isoWeek";
import { isExceptionalWeek, planWeekFor } from "./plan";
import { daysBetween } from "./weekSeries";

export type AlertThresholds = {
  peakOrange: number;
  peakRed: number;
  peakMinHours: number;
  streakAbove: number;
  streakWeeks: number;
  lightWeekBelow: number;
  lightWeekMaxGap: number;
  tsbOrangeBelow: number;
  tsbRedBelow: number;
  ctlRampOrange: number;
  ctlRampRed: number;
  ctlDropWeeks: number;
  monotonyOrange: number;
  restDaysMin: number;
};

export const DEFAULT_THRESHOLDS: AlertThresholds = {
  peakOrange: 0.2,
  peakRed: 0.4,
  peakMinHours: 3,
  streakAbove: 0.1,
  streakWeeks: 3,
  lightWeekBelow: -0.25,
  lightWeekMaxGap: 6,
  tsbOrangeBelow: -25,
  tsbRedBelow: -35,
  ctlRampOrange: 5,
  ctlRampRed: 8,
  ctlDropWeeks: 3,
  monotonyOrange: 2,
  restDaysMin: 2,
};

const ENV_NAMES: Record<keyof AlertThresholds, string> = {
  peakOrange: "ALERT_PEAK_ORANGE",
  peakRed: "ALERT_PEAK_RED",
  peakMinHours: "ALERT_PEAK_MIN_HOURS",
  streakAbove: "ALERT_STREAK_ABOVE",
  streakWeeks: "ALERT_STREAK_WEEKS",
  lightWeekBelow: "LIGHT_WEEK_BELOW",
  lightWeekMaxGap: "LIGHT_WEEK_MAX_GAP",
  tsbOrangeBelow: "TSB_ORANGE_BELOW",
  tsbRedBelow: "TSB_RED_BELOW",
  ctlRampOrange: "CTL_RAMP_ORANGE",
  ctlRampRed: "CTL_RAMP_RED",
  ctlDropWeeks: "CTL_DROP_WEEKS",
  monotonyOrange: "MONOTONY_ORANGE",
  restDaysMin: "REST_DAYS_MIN",
};

/**
 * Reads the alert thresholds from the server environment.
 * @param env Usually `process.env`. A missing, empty or non-numeric variable keeps its default.
 */
export function readThresholds(env: Record<string, string | undefined>): AlertThresholds {
  const entries = Object.entries(ENV_NAMES).map(([key, name]) => {
    const raw = env[name];
    const value = raw === undefined || raw.trim() === "" ? NaN : Number(raw);
    return [key, isNaN(value) ? DEFAULT_THRESHOLDS[key as keyof AlertThresholds] : value];
  });
  return Object.fromEntries(entries) as AlertThresholds;
}

/** What the alerts need to know about one ISO week. */
export type WeekFacts = {
  monday: string;
  hours: number;
  elevation: number;
  // Longest run in hours; null without per-run data.
  longest: number | null;
  // CTL and ATL on the week's last known day, CTL at the end of the week before.
  ctl: number | null;
  atl: number | null;
  ctlBefore: number | null;
  // Daily TSS of the 7 days ending on the week's last known day.
  loads7: number[];
  // Days without a run start; days still to come count as rest. null without per-run data.
  restDays: number | null;
  finished: boolean;
  exceptional: boolean;
};

/** One week of runs from /metricsByActivity: duration (s) and start time of each run. */
export type WeekRuns = { duration: MetricValue[]; startTimeLocal: string[] };

/**
 * Builds the facts of every week of the index from the backend data.
 * @param index ISO Mondays, aligned with `sums`.
 * @param sums Weekly `duration` (s) and `elevationGain` (m).
 * @param daily Daily load; days after `today` are ignored.
 * @param runs Runs of some weeks, by Monday (YYYY-MM-DD). Weeks without an entry get no longest run or rest days.
 * @param today YYYY-MM-DD.
 */
export function buildWeekFacts(
  index: string[],
  sums: DataSeriesType,
  daily: TrainingLoadDaysType,
  runs: Record<string, WeekRuns>,
  today: string
): WeekFacts[] {
  const known = daysBetween(daily, "0000-01-01", today);
  const lastOf = <T>(values: T[]): T | null => (values.length ? values[values.length - 1] : null);
  return index.map((date, i) => {
    const monday = date.slice(0, 10);
    const sunday = addDays(monday, 6);
    const days = daysBetween(known, monday, sunday);
    const before = daysBetween(known, addDays(monday, -7), addDays(monday, -1));
    const lastDay = lastOf(days.date.map((day) => day.slice(0, 10)));
    const week = runs[monday];
    const ran = new Set(week?.startTimeLocal.map((start) => start.slice(0, 10)) ?? []);
    const plan = planWeekFor(monday);
    return {
      monday,
      hours: (sums.duration?.[i] ?? 0) / 3600,
      elevation: sums.elevationGain?.[i] ?? 0,
      longest: week ? Math.max(0, ...week.duration.map((value) => value ?? 0)) / 3600 : null,
      ctl: lastOf(days.ctl),
      atl: lastOf(days.atl),
      ctlBefore: lastOf(before.ctl),
      loads7: lastDay ? daysBetween(known, addDays(lastDay, -6), lastDay).tss : [],
      restDays: week ? [0, 1, 2, 3, 4, 5, 6].filter((d) => !ran.has(addDays(monday, d))).length : null,
      finished: sunday < today,
      exceptional: plan !== undefined && isExceptionalWeek(plan),
    };
  });
}

export type AlertId = "hours" | "dplus" | "long" | "streak" | "tsb" | "ramp" | "drop" | "light" | "mono" | "rest";
export type AlertGroup = "Charge" | "Fatigue" | "Semaine";
export type AlertLevel = "ok" | "orange" | "red";

export type Alert = {
  id: AlertId;
  // In display units: % for peaks, weeks, days, CTL points. null without data.
  value: number | null;
  level: AlertLevel;
  // Orange hidden because the week is exceptional.
  masked: boolean;
  // Peak alert asleep: the 4-week average is under the minimum hours.
  asleep: boolean;
  // Peaks only: the amount compared (hours, or meters for D+).
  amount?: number;
};

export const PEAK_IDS: AlertId[] = ["hours", "dplus", "long"];

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

// Relative change in %, or null without a reference.
const changePercent = (value: number, reference: number | null) =>
  reference === null || reference <= 0 ? null : (value / reference - 1) * 100;

function finalize(id: AlertId, value: number | null, raw: AlertLevel, exceptional: boolean, asleep = false): Alert {
  if (value === null || asleep) return { id, value, level: "ok", masked: false, asleep };
  const masked = exceptional && raw === "orange";
  return { id, value, level: masked ? "ok" : raw, masked, asleep: false };
}

const above = (value: number, orange: number, red: number): AlertLevel =>
  value > red ? "red" : value > orange ? "orange" : "ok";

function peak(
  id: AlertId,
  value: number,
  reference: number | null,
  averageHours: number | null,
  exceptional: boolean,
  t: AlertThresholds
): Alert {
  const change = changePercent(value, reference);
  const asleep = averageHours !== null && averageHours < t.peakMinHours;
  const level = change === null ? "ok" : above(change, t.peakOrange * 100, t.peakRed * 100);
  return { ...finalize(id, change, level, exceptional, asleep), amount: value };
}

// The 4 weeks before week i, or null when the history is shorter.
function previous4(facts: WeekFacts[], i: number): WeekFacts[] | null {
  return i >= 4 ? facts.slice(i - 4, i) : null;
}

const hoursChange = (facts: WeekFacts[], i: number) => {
  const before = previous4(facts, i);
  return before ? changePercent(facts[i].hours, mean(before.map((week) => week.hours))) : null;
};

// A light week: finished, and 25 % (LIGHT_WEEK_BELOW) under the average of the 4 weeks before.
function isLight(facts: WeekFacts[], i: number, t: AlertThresholds): boolean {
  const change = hoursChange(facts, i);
  return facts[i].finished && change !== null && change < t.lightWeekBelow * 100;
}

const ctlChange = (week: WeekFacts) =>
  week.ctl === null || week.ctlBefore === null ? null : week.ctl - week.ctlBefore;

/**
 * Light weeks of a history, from the weekly hours.
 * @returns One flag per week.
 */
export function lightWeeks(facts: WeekFacts[], t: AlertThresholds): boolean[] {
  return facts.map((_, i) => isLight(facts, i, t));
}

/**
 * The 10 alerts of week i.
 * @param facts Weekly history, oldest first; the alerts read up to about 12 weeks before week i.
 * @param i Position of the week in `facts`.
 */
export function weekAlerts(facts: WeekFacts[], i: number, t: AlertThresholds): Alert[] {
  const week = facts[i];
  const exceptional = week.exceptional;
  const before = previous4(facts, i);
  const averageHours = before ? mean(before.map((entry) => entry.hours)) : null;
  const averageElevation = before ? mean(before.map((entry) => entry.elevation)) : null;
  const longestBefore = before?.map((entry) => entry.longest).filter((value): value is number => value !== null);
  const referenceLongest = longestBefore && longestBefore.length ? Math.max(...longestBefore) : null;

  let streak = 0;
  for (let k = i; k >= 0; k--) {
    const change = hoursChange(facts, k);
    if (change === null || change <= t.streakAbove * 100) break;
    streak++;
  }

  const tsb = week.ctl === null || week.atl === null ? null : week.ctl - week.atl;
  const ramp = ctlChange(week);

  let drop = 0;
  for (let k = i; k >= 0; k--) {
    if (isLight(facts, k, t)) continue;
    const change = ctlChange(facts[k]);
    if (change === null || change >= 0) break;
    drop++;
  }

  // Weeks before the 5th can't be judged light (no 4-week reference). Without a light week among the judged ones, the
  // gap is only known to be at least their number: kept when that already reaches the threshold.
  let sinceLight: number | null = 0;
  while (sinceLight <= i - 4 && !isLight(facts, i - sinceLight, t)) sinceLight++;
  if (sinceLight > i - 4 && sinceLight < t.lightWeekMaxGap) sinceLight = null;

  return [
    peak("hours", week.hours, averageHours, averageHours, exceptional, t),
    peak("dplus", week.elevation, averageElevation, averageHours, exceptional, t),
    week.longest === null
      ? finalize("long", null, "ok", exceptional)
      : peak("long", week.longest, referenceLongest, averageHours, exceptional, t),
    finalize("streak", streak, streak >= t.streakWeeks ? "red" : "ok", exceptional),
    finalize(
      "tsb",
      tsb,
      tsb === null ? "ok" : tsb < t.tsbRedBelow ? "red" : tsb < t.tsbOrangeBelow ? "orange" : "ok",
      exceptional
    ),
    finalize("ramp", ramp, ramp === null ? "ok" : above(ramp, t.ctlRampOrange, t.ctlRampRed), exceptional),
    finalize("drop", drop, drop >= t.ctlDropWeeks ? "orange" : "ok", exceptional),
    finalize(
      "light",
      sinceLight,
      sinceLight !== null && sinceLight >= t.lightWeekMaxGap ? "orange" : "ok",
      exceptional
    ),
    alertMonotony(week.loads7, exceptional, t),
    finalize(
      "rest",
      week.restDays,
      week.restDays !== null && week.restDays < t.restDaysMin ? "orange" : "ok",
      exceptional
    ),
  ];
}

/**
 * Training monotony: mean of the daily loads divided by their standard deviation.
 * @param loads Daily TSS of 7 days (rest days at 0).
 * @returns No value under 7 days or when every day has the same load.
 */
export function monotony(loads: number[]): number | null {
  if (loads.length < 7) return null;
  const days = loads.slice(-7);
  const average = mean(days);
  const deviation = Math.sqrt(mean(days.map((value) => (value - average) ** 2)));
  return deviation === 0 ? null : average / deviation;
}

function alertMonotony(loads: number[], exceptional: boolean, t: AlertThresholds): Alert {
  const value = monotony(loads);
  return finalize("mono", value, value !== null && value > t.monotonyOrange ? "orange" : "ok", exceptional);
}

export type WeekStatus = "ok" | "vigilance" | "stop";

/** Stop with at least one red, Vigilance with at least one orange, OK otherwise. */
export function weekStatus(alerts: Alert[]): WeekStatus {
  if (alerts.some((alert) => alert.level === "red")) return "stop";
  return alerts.some((alert) => alert.level === "orange") ? "vigilance" : "ok";
}

/**
 * The 4 last weeks done before next week: the week at position i if it is finished, otherwise the 4 before it.
 */
export function announcementReference(facts: WeekFacts[], i: number): WeekFacts[] {
  const end = facts[i].finished ? i + 1 : i;
  return facts.slice(Math.max(0, end - 4), end);
}

export type PlannedWeek = {
  hours: number;
  elevation: number;
  // Longest planned run in hours; null when the plan doesn't say.
  longest: number | null;
  exceptional: boolean;
};

/**
 * The peak alerts the next week's plan would raise, against the 4 last weeks done.
 * @param planned Next week's planned hours, D+ and longest run.
 * @param last4 The 4 weeks before the next one, oldest first.
 * @returns Only the orange and red alerts.
 */
export function nextWeekAnnouncement(planned: PlannedWeek, last4: WeekFacts[], t: AlertThresholds): Alert[] {
  if (last4.length < 4) return [];
  const averageHours = mean(last4.map((week) => week.hours));
  const longest = last4.map((week) => week.longest).filter((value): value is number => value !== null);
  const alerts = [
    peak("hours", planned.hours, averageHours, averageHours, planned.exceptional, t),
    peak("dplus", planned.elevation, mean(last4.map((week) => week.elevation)), averageHours, planned.exceptional, t),
    ...(planned.longest === null
      ? []
      : [
          peak(
            "long",
            planned.longest,
            longest.length ? Math.max(...longest) : null,
            averageHours,
            planned.exceptional,
            t
          ),
        ]),
  ];
  return alerts.filter((alert) => alert.level !== "ok");
}

export type AlertKind = "pct" | "weeks" | "days" | "decimal" | "delta" | "number";

export type AlertDef = {
  id: AlertId;
  label: string;
  group: AlertGroup;
  kind: AlertKind;
  // Gauge scale; min > max reverses it so danger stays on the right.
  min: number;
  max: number;
};

export const ALERT_DEFS: AlertDef[] = [
  { id: "hours", label: "Heures", group: "Charge", kind: "pct", min: -40, max: 80 },
  { id: "dplus", label: "D+", group: "Charge", kind: "pct", min: -40, max: 80 },
  { id: "long", label: "Plus longue sortie", group: "Charge", kind: "pct", min: -40, max: 80 },
  { id: "streak", label: "Progression continue", group: "Charge", kind: "weeks", min: 0, max: 5 },
  { id: "tsb", label: "Fraîcheur (TSB)", group: "Fatigue", kind: "number", min: 10, max: -50 },
  { id: "ramp", label: "Montée de forme", group: "Fatigue", kind: "delta", min: -4, max: 12 },
  { id: "drop", label: "Baisse de forme", group: "Fatigue", kind: "weeks", min: 0, max: 5 },
  { id: "light", label: "Semaine légère", group: "Semaine", kind: "weeks", min: 0, max: 8 },
  { id: "mono", label: "Monotonie", group: "Semaine", kind: "decimal", min: 0, max: 3 },
  { id: "rest", label: "Repos", group: "Semaine", kind: "days", min: 5, max: 0 },
];

export const ALERT_GROUPS: AlertGroup[] = ["Charge", "Fatigue", "Semaine"];

export const alertDef = (id: AlertId) => ALERT_DEFS.find((def) => def.id === id) as AlertDef;

const MINUS = "−";

/**
 * A value as the gauges show it: typographic minus, decimal comma, unit.
 * @example formatAlertValue("pct", 45) → "+45 %"; formatAlertValue("number", -25) → "−25"
 */
export function formatAlertValue(kind: AlertKind, value: number): string {
  const decimals = kind === "decimal" || kind === "delta";
  const rounded = decimals ? Math.round(value * 10) / 10 : Math.round(value);
  const digits = Math.abs(rounded).toLocaleString("fr-FR", {
    minimumFractionDigits: decimals ? 1 : 0,
    maximumFractionDigits: decimals ? 1 : 0,
  });
  const sign = rounded < 0 ? MINUS : rounded > 0 && (kind === "pct" || kind === "delta") ? "+" : "";
  if (kind === "pct") return `${sign}${digits} %`;
  if (kind === "weeks") return `${digits} sem.`;
  if (kind === "days") return `${digits} j`;
  return `${sign}${digits}`;
}

/** Where a gauge changes color, in display units, with the threshold as written under the bar. */
export type GaugeMark = { at: number; label: string };

/**
 * The orange and red marks of an alert's gauge. Counts (weeks, days) change color halfway between two integers.
 */
export function gaugeMarks(id: AlertId, t: AlertThresholds): { orange?: GaugeMark; red?: GaugeMark } {
  const percent = (ratio: number) => formatAlertValue("pct", ratio * 100);
  const weeks = (count: number): GaugeMark => ({ at: count - 0.5, label: formatAlertValue("weeks", count) });
  switch (id) {
    case "hours":
    case "dplus":
    case "long":
      return {
        orange: { at: t.peakOrange * 100, label: percent(t.peakOrange) },
        red: { at: t.peakRed * 100, label: percent(t.peakRed) },
      };
    case "streak":
      return { red: weeks(t.streakWeeks) };
    case "tsb":
      return {
        orange: { at: t.tsbOrangeBelow, label: formatAlertValue("number", t.tsbOrangeBelow) },
        red: { at: t.tsbRedBelow, label: formatAlertValue("number", t.tsbRedBelow) },
      };
    case "ramp":
      return {
        orange: { at: t.ctlRampOrange, label: formatAlertValue("delta", t.ctlRampOrange) },
        red: { at: t.ctlRampRed, label: formatAlertValue("delta", t.ctlRampRed) },
      };
    case "drop":
      return { orange: weeks(t.ctlDropWeeks) };
    case "light":
      return { orange: weeks(t.lightWeekMaxGap) };
    case "mono":
      return { orange: { at: t.monotonyOrange, label: formatAlertValue("number", t.monotonyOrange) } };
    case "rest":
      return { orange: { at: t.restDaysMin - 0.5, label: `< ${formatAlertValue("days", t.restDaysMin)}` } };
  }
}
