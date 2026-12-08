import { describe, expect, it } from "vitest";
import {
  type Alert,
  type AlertId,
  alertsByWeek,
  announcementReference,
  DEFAULT_THRESHOLDS,
  nextWeekAnnouncement,
  readThresholds,
  weekAlerts,
  weekStatus,
  type WeekFacts,
} from "./alerts";

const t = DEFAULT_THRESHOLDS;

// A finished, quiet week; tests override what they need.
function week(overrides: Partial<WeekFacts> = {}): WeekFacts {
  return {
    monday: "2026-01-05",
    hours: 7.9,
    elevation: 2110,
    longest: 2.6,
    ctl: 50,
    atl: 55,
    ctlBefore: 50,
    loads7: [100, 0, 80, 50, 0, 120, 60],
    restDays: 2,
    finished: true,
    exceptional: false,
    ...overrides,
  };
}

// Nine weeks before the tested one: 4 weeks at 8 h, a light week at 5 h 30, then 4 weeks at 7 h 54.
function history(): WeekFacts[] {
  return [8, 8, 8, 8, 5.5, 7.9, 7.9, 7.9, 7.9].map((hours) => week({ hours }));
}

const byId = (alerts: Alert[]) =>
  Object.fromEntries(alerts.map((alert) => [alert.id, alert])) as Record<AlertId, Alert>;

describe("weekAlerts", () => {
  it("whenWeekAlerts_thenWeekOf11May2026IsStop", () => {
    // Given
    const facts = [
      ...history(),
      week({ hours: 7.9 * 1.45, elevation: 2110 * 1.48, longest: 2.6 * 1.15, ctlBefore: 52.4, ctl: 58.4, atl: 79.4 }),
    ];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    const alert = byId(alerts);
    expect(alert.hours).toMatchObject({ level: "red" });
    expect(alert.hours.value).toBeCloseTo(45);
    expect(alert.dplus).toMatchObject({ level: "red" });
    expect(alert.dplus.value).toBeCloseTo(48);
    expect(alert.ramp).toMatchObject({ level: "orange" });
    expect(alert.ramp.value).toBeCloseTo(6);
    const others = alerts.filter((entry) => !["hours", "dplus", "ramp"].includes(entry.id));
    expect(others.every((entry) => entry.level === "ok")).toBe(true);
    expect(weekStatus(alerts)).toBe("stop");
  });

  it("whenWeekAlerts_thenWeekOf16February2026HasNoAlert", () => {
    // Given
    const facts = [
      ...history(),
      week({
        hours: 7.9 * 1.06,
        elevation: 2110 * 1.12,
        longest: 2.6 * 0.9,
        ctlBefore: 50,
        ctl: 51.8,
        atl: 59.8,
        restDays: 3,
      }),
    ];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    expect(alerts.filter((alert) => alert.level !== "ok")).toEqual([]);
    expect(weekStatus(alerts)).toBe("ok");
  });

  it("whenWeekAlerts_thenExceptionalWeekHasNoOrangeButKeepsRed", () => {
    // Given
    const facts = [
      ...history(),
      week({ hours: 7.9 * 1.3, elevation: 2110 * 1.48, ctlBefore: 52.4, ctl: 58.4, atl: 79.4, exceptional: true }),
    ];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    const alert = byId(alerts);
    expect(alert.hours).toMatchObject({ level: "ok", masked: true });
    expect(alert.ramp).toMatchObject({ level: "ok", masked: true });
    expect(alert.dplus).toMatchObject({ level: "red", masked: false });
    expect(alerts.some((entry) => entry.level === "orange")).toBe(false);
  });

  it("whenWeekAlerts_thenPeakAlertsSleepUnder3HoursOfAverage", () => {
    // Given
    const facts = [
      ...[2, 2, 2, 2, 2].map((hours) => week({ hours, longest: 1 })),
      week({ hours: 4, elevation: 4000, longest: 2 }),
    ];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    const alert = byId(alerts);
    for (const id of ["hours", "dplus", "long"] as const)
      expect(alert[id]).toMatchObject({ level: "ok", asleep: true });
    expect(alert.hours.value).toBeCloseTo(100);
  });

  it("whenWeekAlerts_thenPeakAlertsKeepTheirAmount", () => {
    // Given
    const facts = [...history(), week({ hours: 11.5, elevation: 3120, longest: 3 })];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    const alert = byId(alerts);
    expect([alert.hours.amount, alert.dplus.amount, alert.long.amount]).toEqual([11.5, 3120, 3]);
    expect(alert.tsb.amount).toBeUndefined();
  });

  it("whenWeekAlerts_thenRestDaysUnderMinimumAreOrange", () => {
    // Given
    const facts = [...history(), week({ restDays: 1 })];

    // When
    const alerts = weekAlerts(facts, facts.length - 1, t);

    // Then
    expect(byId(alerts).rest).toMatchObject({ value: 1, level: "orange" });
  });
});

describe("alertsByWeek", () => {
  it("whenAlertsByWeek_thenFlagsLightWeeksAndCountsSinceTheLast", () => {
    // Given
    const facts = history();

    // When
    const byWeek = alertsByWeek(facts, t);

    // Then
    expect(byWeek.map((entry) => entry.light)).toEqual([false, false, false, false, true, false, false, false, false]);
    expect(byId(byWeek[8].alerts).light.value).toBe(4);
  });
});

describe("nextWeekAnnouncement", () => {
  const last4 = [6, 6, 6, 6].map((hours) => week({ hours, elevation: 1500, longest: 2.5 }));

  it("whenNextWeekAnnouncement_thenKeepsOnlyAlertsAboveThresholds", () => {
    // Given
    const planned = { hours: 6.5, elevation: 2000, longest: 2.5, exceptional: false };

    // When
    const alerts = nextWeekAnnouncement(planned, last4, t);

    // Then
    expect(alerts.map((alert) => [alert.id, alert.level])).toEqual([["dplus", "orange"]]);
    expect(alerts[0].value).toBeCloseTo(33.3, 1);
  });

  it("whenNextWeekAnnouncement_thenExceptionalWeekShowsOnlyRed", () => {
    // Given
    const planned = { hours: 9, elevation: 2000, longest: 2.5, exceptional: true };

    // When
    const alerts = nextWeekAnnouncement(planned, last4, t);

    // Then
    expect(alerts.map((alert) => [alert.id, alert.level])).toEqual([["hours", "red"]]);
  });

  it("whenNextWeekAnnouncement_thenNothingUnder3HoursOfAverage", () => {
    // Given
    const quiet = [2, 2, 2, 2].map((hours) => week({ hours, elevation: 500, longest: 1 }));
    const planned = { hours: 6, elevation: 2000, longest: 3, exceptional: false };

    // When
    const alerts = nextWeekAnnouncement(planned, quiet, t);

    // Then
    expect(alerts).toEqual([]);
  });
});

describe("announcementReference", () => {
  it("whenAnnouncementReference_thenLeavesOutTheUnfinishedWeek", () => {
    // Given
    const facts = [8, 8, 8, 8, 0.5].map((hours, i) => week({ hours, finished: i < 4 }));

    // When
    const reference = announcementReference(facts, 4);

    // Then
    expect(reference.map((entry) => entry.hours)).toEqual([8, 8, 8, 8]);
  });

  it("whenAnnouncementReference_thenKeepsAFinishedWeek", () => {
    // Given
    const facts = [7, 8, 8, 8, 9].map((hours) => week({ hours }));

    // When
    const reference = announcementReference(facts, 4);

    // Then
    expect(reference.map((entry) => entry.hours)).toEqual([8, 8, 8, 9]);
  });
});

describe("readThresholds", () => {
  it("whenReadThresholds_thenMissingVariableKeepsDefault", () => {
    // Given
    const env = { TSB_RED_BELOW: "-40", ALERT_PEAK_ORANGE: "", MONOTONY_ORANGE: "abc" };

    // When
    const thresholds = readThresholds(env);

    // Then
    expect(thresholds).toEqual({ ...DEFAULT_THRESHOLDS, tsbRedBelow: -40 });
  });
});
