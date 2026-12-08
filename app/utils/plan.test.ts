// Also run before every build (npm "prebuild"): a mistake in a season file stops the deploy.
import { describe, expect, it } from "vitest";
import { planFor, PLANS, RENFO } from "./plan";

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
    const ids = library.sessions.map((session) => session.id);

    // Then
    expect(ids).toContain("A-1");
    expect(ids).toContain("B_haut-3");
  });
});
