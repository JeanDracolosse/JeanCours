import { describe, expect, it } from "vitest";
import type { Level, Metric } from "~/interfaces";
import { activeAlerts, activeThreshold, remaining } from "./dashboard";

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

  it("whenRemaining_thenSubtractsTheLongRunAndStopsAtZero", () => {
    // Given
    const plan = { hours: 6, dplus: 1500 };
    const done = { hours: 2.5, dplus: 400 };
    const longRun = { hours: 2.25, dplus: 1200 };

    // When
    const left = remaining(plan, done, longRun);

    // Then
    expect(left).toEqual({ hours: 1.25, dplus: 0 });
  });
});
