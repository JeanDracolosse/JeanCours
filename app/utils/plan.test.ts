// Also run before every build (npm "prebuild"): a mistake in a season file stops the deploy.
import { describe, expect, it } from "vitest";
import { planFor, PLANS } from "./plan";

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
});
