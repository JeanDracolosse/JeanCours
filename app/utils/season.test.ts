import { describe, expect, it } from "vitest";
import type { SeasonPlan } from "~/interfaces";
import { currentSeasonYear, lastPlanYear, seasonFor } from "./season";

// Only the dates matter to the season functions.
const fakePlan = (year: number, start: string, end: string): SeasonPlan => ({
  year,
  name: `Saison ${year}`,
  raceDay: end,
  start,
  end,
  phases: [],
  renfo: { sessions: [], variants: {} },
  weeks: [],
});

const plan2027 = fakePlan(2027, "2026-12-07", "2027-07-18");
const plan2029 = fakePlan(2029, "2028-12-04", "2029-07-15");
const plans = [plan2027, plan2029];

describe("seasonFor", () => {
  it("whenSeasonFor_thenYearBeforeThePlanStopsWhenThePlanStarts", () => {
    // Given
    const year = 2026;

    // When
    const season = seasonFor(year, plans);

    // Then
    expect(season).toEqual({ year, plan: false, from: "2025-12-29", to: "2026-12-06" });
  });

  it("whenSeasonFor_thenYearAfterThePlanStartsRightAfterIt", () => {
    // Given
    const year = 2028;

    // When
    const season = seasonFor(year, plans);

    // Then
    expect(season).toEqual({ year, plan: false, from: "2027-07-19", to: "2028-12-03" });
  });

  it("whenSeasonFor_thenEachPlanGivesItsWeeks", () => {
    // Given
    const years = [2027, 2029];

    // When
    const seasons = years.map((year) => seasonFor(year, plans));

    // Then
    expect(seasons).toEqual([
      { year: 2027, plan: true, from: "2026-12-07", to: "2027-07-18" },
      { year: 2029, plan: true, from: "2028-12-04", to: "2029-07-15" },
    ]);
  });
});

describe("seasonFor with plans in a row", () => {
  it("whenSeasonFor_thenPlanSeasonStartsAfterTheRaceOfTheYearBefore", () => {
    // Given
    const plan2028 = fakePlan(2028, "2027-12-06", "2028-07-16");

    // When
    const season = seasonFor(2028, [plan2027, plan2028]);

    // Then
    expect(season).toEqual({ year: 2028, plan: true, from: "2027-07-19", to: "2028-07-16" });
  });
});

describe("currentSeasonYear", () => {
  it("whenCurrentSeasonYear_thenDaysAfterTheRaceBelongToTheNextSeason", () => {
    // Given
    const today = "2027-09-01";

    // When
    const year = currentSeasonYear(today, [plan2027]);

    // Then
    expect(year).toBe(2028);
  });

  it("whenCurrentSeasonYear_thenPlanWeeksBelongToThePlanSeason", () => {
    // Given
    const today = "2028-12-08";

    // When
    const year = currentSeasonYear(today, plans);

    // Then
    expect(year).toBe(2029);
  });

  it("whenCurrentSeasonYear_thenWeeksBetweenARaceAndTheNextPlanGoToThatPlan", () => {
    // Given
    const plan2028 = fakePlan(2028, "2027-12-06", "2028-07-16");

    // When
    const year = currentSeasonYear("2027-09-01", [plan2027, plan2028]);

    // Then
    expect(year).toBe(2028);
  });
});

describe("lastPlanYear", () => {
  it("whenLastPlanYear_thenLatestRaceYear", () => {
    // Given
    const sorted = plans;

    // When
    const year = lastPlanYear(sorted);

    // Then
    expect(year).toBe(2029);
  });
});
