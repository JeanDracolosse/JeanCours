import { describe, expect, it } from "vitest";
import { PLAN } from "./plan";
import { currentSeasonYear, PLAN_YEAR, seasonFor } from "./season";

const planEnd = PLAN[PLAN.length - 1].end;

describe("seasonFor", () => {
  it("whenSeasonFor_thenYearBeforeThePlanStopsWhenThePlanStarts", () => {
    // Given
    const year = PLAN_YEAR - 1;

    // When
    const season = seasonFor(year);

    // Then
    expect(season).toEqual({ year, plan: false, from: "2025-12-29", to: "2026-12-06" });
  });

  it("whenSeasonFor_thenYearAfterThePlanStartsRightAfterIt", () => {
    // Given
    const year = PLAN_YEAR + 1;

    // When
    const season = seasonFor(year);

    // Then
    expect(season.from).toBe("2027-07-19");
    expect(planEnd).toBe("2027-07-18");
  });
});

describe("currentSeasonYear", () => {
  it("whenCurrentSeasonYear_thenDaysAfterTheRaceBelongToTheNextSeason", () => {
    // Given
    const today = "2027-09-01";

    // When
    const year = currentSeasonYear(today);

    // Then
    expect(year).toBe(PLAN_YEAR + 1);
    expect(seasonFor(year).from <= today).toBe(true);
  });

  it("whenCurrentSeasonYear_thenPlanWeeksBelongToThePlanSeason", () => {
    // Given
    const today = "2026-12-08";

    // When
    const year = currentSeasonYear(today);

    // Then
    expect(year).toBe(PLAN_YEAR);
  });
});
