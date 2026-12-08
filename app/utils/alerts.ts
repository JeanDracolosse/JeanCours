// Load alerts of a week (pure functions, no fetch). Thresholds come from .env, with the defaults below.
import type { DataSeriesType, MetricValue, TrainingLoadDaysType } from "~/interfaces";
import { addDays } from "./isoWeek";
import { isExceptionalWeek, planWeekFor } from "./plan";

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
  // Position of each known day in `daily`.
  const position = new Map<string, number>();
  daily.date.forEach((date, k) => {
    if (date.slice(0, 10) <= today) position.set(date.slice(0, 10), k);
  });
  const weekDays = (last: string) => [-6, -5, -4, -3, -2, -1, 0].map((d) => addDays(last, d));
  // Position of the last known day of the 7 ending on `last`.
  const lastKnown = (last: string) =>
    weekDays(last)
      .reverse()
      .map((day) => position.get(day))
      .find((k) => k !== undefined) ?? null;
  return index.map((date, i) => {
    const monday = date.slice(0, 10);
    const sunday = addDays(monday, 6);
    const last = lastKnown(sunday);
    const before = lastKnown(addDays(monday, -1));
    const week = runs[monday];
    const ran = new Set(week?.startTimeLocal.map((start) => start.slice(0, 10)) ?? []);
    const plan = planWeekFor(monday);
    return {
      monday,
      hours: (sums.duration?.[i] ?? 0) / 3600,
      elevation: sums.elevationGain?.[i] ?? 0,
      longest: week ? Math.max(0, ...week.duration.map((value) => value ?? 0)) / 3600 : null,
      ctl: last === null ? null : daily.ctl[last],
      atl: last === null ? null : daily.atl[last],
      ctlBefore: before === null ? null : daily.ctl[before],
      loads7:
        last === null
          ? []
          : weekDays(daily.date[last].slice(0, 10)).flatMap((day) => {
              const k = position.get(day);
              return k === undefined ? [] : [daily.tss[k]];
            }),
      restDays: week ? weekDays(sunday).filter((day) => !ran.has(day)).length : null,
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

type PeakTarget = Pick<WeekFacts, "hours" | "elevation" | "longest" | "exceptional">;

/**
 * Hours, D+ and longest run against the 4 weeks before (average, and max for the longest run).
 * @param before The 4 weeks before, or null when the history is shorter.
 */
function peakAlerts(target: PeakTarget, before: WeekFacts[] | null, t: AlertThresholds): Alert[] {
  const averageHours = before ? mean(before.map((week) => week.hours)) : null;
  const averageElevation = before ? mean(before.map((week) => week.elevation)) : null;
  const longest = before?.map((week) => week.longest).filter((value): value is number => value !== null) ?? [];
  const referenceLongest = longest.length ? Math.max(...longest) : null;
  return [
    peak("hours", target.hours, averageHours, averageHours, target.exceptional, t),
    peak("dplus", target.elevation, averageElevation, averageHours, target.exceptional, t),
    target.longest === null
      ? finalize("long", null, "ok", target.exceptional)
      : peak("long", target.longest, referenceLongest, averageHours, target.exceptional, t),
  ];
}

const ctlChange = (week: WeekFacts) =>
  week.ctl === null || week.ctlBefore === null ? null : week.ctl - week.ctlBefore;

/** The alerts of every week, with its light-week flag. */
export type WeekAlerts = { alerts: Alert[]; light: boolean };

/**
 * The 10 alerts of every week of a history, in one pass.
 * @param facts Weekly history, oldest first; a week's alerts read up to about 12 weeks before it.
 */
export function alertsByWeek(facts: WeekFacts[], t: AlertThresholds): WeekAlerts[] {
  let streak = 0;
  let drop = 0;
  let lastLight = -1;
  return facts.map((week, i) => {
    const before = i >= 4 ? facts.slice(i - 4, i) : null;
    const change = before ? changePercent(week.hours, mean(before.map((entry) => entry.hours))) : null;
    // A light week: finished, and 25 % (LIGHT_WEEK_BELOW) under the average of the 4 weeks before.
    const light = week.finished && change !== null && change < t.lightWeekBelow * 100;
    if (light) lastLight = i;
    streak = change !== null && change > t.streakAbove * 100 ? streak + 1 : 0;
    const ramp = ctlChange(week);
    // Light weeks neither count in nor break a drop.
    if (!light) drop = ramp !== null && ramp < 0 ? drop + 1 : 0;
    // Weeks before the 5th can't be judged light (no 4-week reference). Without a light week among the judged ones,
    // the gap is only known to be at least their number: kept when that already reaches the threshold.
    const judged = i - 3;
    const sinceLight = lastLight >= 0 ? i - lastLight : judged >= t.lightWeekMaxGap ? judged : null;
    return { alerts: alertsOf(week, before, streak, ramp, drop, sinceLight, t), light };
  });
}

/** The 10 alerts of week i; prefer `alertsByWeek` for several weeks of the same history. */
export function weekAlerts(facts: WeekFacts[], i: number, t: AlertThresholds): Alert[] {
  return alertsByWeek(facts.slice(0, i + 1), t)[i].alerts;
}

function alertsOf(
  week: WeekFacts,
  before: WeekFacts[] | null,
  streak: number,
  ramp: number | null,
  drop: number,
  sinceLight: number | null,
  t: AlertThresholds
): Alert[] {
  const exceptional = week.exceptional;
  const tsb = week.ctl === null || week.atl === null ? null : week.ctl - week.atl;
  return [
    ...peakAlerts(week, before, t),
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

// Longest planned run in hours; null when the plan doesn't say.
export type PlannedWeek = PeakTarget;

/**
 * The peak alerts the next week's plan would raise, against the 4 last weeks done.
 * @param planned Next week's planned hours, D+ and longest run.
 * @param last4 The 4 weeks before the next one, oldest first.
 * @returns Only the orange and red alerts.
 */
export function nextWeekAnnouncement(planned: PlannedWeek, last4: WeekFacts[], t: AlertThresholds): Alert[] {
  if (last4.length < 4) return [];
  return peakAlerts(planned, last4, t).filter((alert) => alert.level !== "ok");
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
