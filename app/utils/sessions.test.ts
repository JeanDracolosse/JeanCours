import { describe, expect, it } from "vitest";
import { planFor } from "./plan";
import { longRunAmount, weekBlocks } from "./sessions";

describe("longRunAmount", () => {
  it.each([
    ["2h15 · 700 D+", { hours: 2.25, dplus: 700 }],
    ["Back-to-back 8h + 3h", { hours: 11, dplus: 0 }],
    ["6h de nuit (départ 1 h) · 2500 D+", { hours: 6, dplus: 2500 }],
    ["9h · 3000 D+ · descente ciblée 30'", { hours: 9, dplus: 3000 }],
  ])("whenLongRunAmount_thenReadsHoursAndElevationOf %s", (label, expected) => {
    // Given
    const text = label;

    // When
    const amount = longRunAmount(text);

    // Then
    expect(amount).toEqual(expected);
  });
});

const planWeek = (number: number) => planFor(2027)!.weeks[number - 1];

describe("weekBlocks", () => {
  it("whenWeekBlocks_thenShowsTheFileTextsWithoutEstimates", () => {
    // Given
    const week = planWeek(1);

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => `${item.kind}: ${item.text}`))).toEqual([
      ["daniels: R · 8×200 m récup 200 m trot", "renfo: Base A"],
      ["renfo: Base B"],
      ["longue: 2h15 · 700 D+"],
    ]);
  });

  it("whenWeekBlocks_thenAloneSessionStaysApartFromTheDanielsSession", () => {
    // Given
    const week = planWeek(30); // [Affûtage A légère, Spécifique haut du corps]

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => item.text))).toEqual([
      ["T · 4×1 km récup 1'", "Affûtage A légère"],
      ["Spécifique haut du corps"],
      ["4h · 1500 D+"],
    ]);
  });

  it("whenWeekBlocks_thenLongRunCarriesItsNutrition", () => {
    // Given
    const week = planWeek(30);

    // When
    const long = weekBlocks(week).at(-1)!.items[0];

    // Then
    expect(long).toEqual({ kind: "longue", text: "4h · 1500 D+", detail: "80 g/h" });
  });

  it("whenWeekBlocks_thenStrengthSessionsLinkToTheRenfoPage", () => {
    // Given
    const week = planWeek(30);

    // When
    const links = weekBlocks(week).flatMap((block) => block.items.map((item) => item.to));

    // Then
    expect(links).toEqual([
      undefined,
      "/renfo#Aff%C3%BBtage%20A%20l%C3%A9g%C3%A8re",
      "/renfo#Sp%C3%A9cifique%20haut%20du%20corps",
      undefined,
    ]);
  });
});
