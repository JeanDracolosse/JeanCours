// Also run before every build (npm "prebuild"): a mistake in a season file stops the deploy.
import { describe, expect, it } from "vitest";
import { planFor, planProgress, PLANS, RENFO } from "./plan";

describe("planProgress", () => {
  it("whenPlanProgress_thenWeekNumberWeekCountAndDaysToRace", () => {
    // Given
    const day = "2026-12-07";

    // When
    const progress = planProgress(2027, day);

    // Then
    expect(progress).toEqual({ week: 1, weeks: 32, days: 221 });
  });

  it("whenPlanProgress_thenNothingWithoutAPlan", () => {
    // Given
    const year = 2001;

    // When
    const progress = planProgress(year, "2001-03-01");

    // Then
    expect(progress).toBeNull();
  });
});

describe("PLANS", () => {
  it("whenPlansLoad_thenEverySeasonFileIsValid", () => {
    // Given
    const plans = PLANS;

    // When
    const years = plans.map((plan) => plan.year);

    // Then
    expect(years).toContain(2027);
    expect(planFor(2027)?.weeks).toHaveLength(32);
  });

  it("whenRenfoLoads_thenSessionsComeFromTheirOwnFile", () => {
    // Given
    const library = RENFO;

    // When
    const names = library.sessions.map((session) => session.name);

    // Then
    expect(names).toContain("Base A");
    expect(names).toContain("Spécifique haut du corps");
  });
});
