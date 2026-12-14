import { describe, expect, it } from "vitest";
import type { Level, Metric } from "~/interfaces";
import { activeAlerts, activeThreshold, remaining, weekBars, withShockWeeks } from "./dashboard";

const metric = (id: string, level: Level | null): Metric => ({
  id,
  group: "Charge",
  label: id,
  subtitle: null,
  value: 1,
  display: "1",
  level,
  thresholds: [
    { value: 1.2, display: "+20 %", level: "orange" },
    { value: 1.4, display: "+40 %", level: "red" },
  ],
  reference: { value: null, display: null, label: null },
  series: [],
});

describe("activeAlerts", () => {
  it("whenActiveAlerts_thenRedFirstWithoutOkOrUnjudged", () => {
    // Given
    const metrics = [metric("hours", "orange"), metric("tsb", "ok"), metric("pace", null), metric("ramp", "red")];

    // When
    const alerts = activeAlerts(metrics);

    // Then
    expect(alerts.map((alert) => alert.id)).toEqual(["ramp", "hours"]);
  });
});

describe("activeThreshold", () => {
  it("whenActiveThreshold_thenTheLineOfTheMetricLevel", () => {
    // Given
    const red = metric("hours", "red");

    // When
    const line = activeThreshold(red);

    // Then
    expect(line?.display).toBe("+40 %");
  });

  it("whenActiveThreshold_thenNothingWhenOk", () => {
    // Given
    const ok = metric("hours", "ok");

    // When
    const line = activeThreshold(ok);

    // Then
    expect(line).toBeUndefined();
  });
});

describe("remaining", () => {
  it("whenRemaining_thenPlanMinusDone", () => {
    // Given
    const plan = { hours: 6, dplus: 1500 };
    const done = { hours: 2.5, dplus: 400 };

    // When
    const left = remaining(plan, done);

    // Then
    expect(left).toEqual({ hours: 3.5, dplus: 1100 });
  });

  it("whenRemaining_thenSubtractsTheTickedSessionsAndStopsAtZero", () => {
    // Given
    const plan = { hours: 6, dplus: 1500 };
    const done = { hours: 2.5, dplus: 400 };
    const ticked = [
      { hours: 1, dplus: 0 },
      { hours: 2.25, dplus: 1200 },
    ];

    // When
    const left = remaining(plan, done, ticked);

    // Then
    expect(left).toEqual({ hours: 0.25, dplus: 0 });
  });
});

describe("weekBars", () => {
  it("whenWeekBars_thenWeeksToComeKeepTheirPlan", () => {
    // Given
    const plan = [
      { start: "2026-12-07", run_hours: 6 },
      { start: "2026-12-14", run_hours: 4 },
      { start: "2026-12-21", run_hours: 5.5 },
    ];
    const done = {
      weeks: ["2026-12-07", "2026-12-14"],
      hours: [
        { value: 6.2, display: "6 h 12" },
        { value: 1, display: "1 h" },
      ],
    };

    // When
    const bars = weekBars(plan, done);

    // Then
    expect(bars).toEqual([
      { monday: "2026-12-07", planned: 6, done: 6.2 },
      { monday: "2026-12-14", planned: 4, done: 1 },
      { monday: "2026-12-21", planned: 5.5, done: null },
    ]);
  });

  it("whenWeekBars_thenWeeksOutsideThePlanHaveNoPlan", () => {
    // Given
    const done = { weeks: ["2026-11-30"], hours: [{ value: 3, display: "3 h" }] };

    // When
    const bars = weekBars([{ start: "2026-12-07", run_hours: 6 }], done);

    // Then
    expect(bars).toEqual([
      { monday: "2026-11-30", planned: null, done: 3 },
      { monday: "2026-12-07", planned: 6, done: null },
    ]);
  });

  it("whenWeekBars_thenSeasonToComeShowsOnlyThePlan", () => {
    // Given
    const plan = [{ start: "2027-12-06", run_hours: 6 }];

    // When
    const bars = weekBars(plan, null);

    // Then
    expect(bars).toEqual([{ monday: "2027-12-06", planned: 6, done: null }]);
  });
});

describe("withShockWeeks", () => {
  const MONDAY = "2027-05-10";
  const plans = new Map([[MONDAY, { hours: 10, dplus: 3000 }]]);
  const point = (x: string, level: Level | null) => ({ x, value: 1, display: "1", level });

  it("whenWithShockWeeks_thenAlertWithinPlanIsPlanned", () => {
    // Given
    const metrics = [metric("hours", "red"), metric("dplus", "orange"), metric("tsb", "red")];
    const done = new Map([[MONDAY, { hours: 11, dplus: 3300 }]]);

    // When
    const shown = withShockWeeks(metrics, plans, done, MONDAY);

    // Then
    expect(shown.map((entry) => entry.level)).toEqual(["planned", "planned", "red"]);
  });

  it("whenWithShockWeeks_thenAlertOver10PercentAbovePlanStays", () => {
    // Given
    const metrics = [metric("hours", "red"), metric("dplus", "orange")];
    const done = new Map([[MONDAY, { hours: 11.5, dplus: 3000 }]]);

    // When
    const shown = withShockWeeks(metrics, plans, done, MONDAY);

    // Then
    expect(shown.map((entry) => entry.level)).toEqual(["red", "planned"]);
  });

  it("whenWithShockWeeks_thenOtherWeeksKeepTheirLevel", () => {
    // Given
    const metrics = [metric("hours", "red")];
    const done = new Map([["2027-05-17", { hours: 10, dplus: 3000 }]]);

    // When
    const shown = withShockWeeks(metrics, plans, done, "2027-05-17");

    // Then
    expect(shown[0].level).toBe("red");
  });

  it("whenWithShockWeeks_thenSeriesPointsOfShockWeeksArePlanned", () => {
    // Given
    const hours = { ...metric("hours", "ok"), series: [point("2027-05-03", "orange"), point(MONDAY, "orange")] };
    const done = new Map([[MONDAY, { hours: 10, dplus: 3000 }]]);

    // When
    const [shown] = withShockWeeks([hours], plans, done, "2027-05-17");

    // Then
    expect(shown.series.map((entry) => entry.level)).toEqual(["orange", "planned"]);
  });
});
