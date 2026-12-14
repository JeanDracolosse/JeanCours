import { describe, expect, it } from "vitest";
import { planFor } from "./plan";
import { sessionText, weekBlocks } from "./sessions";

describe("sessionText", () => {
  it.each([
    [{ label: "de nuit", hours: 6, dplus: 2500 }, "6 h · 2500 D+ · de nuit"],
    [{ label: "", hours: 2.25, dplus: 700 }, "2 h 15 · 700 D+"],
    [{ label: "R · 8×200 m", hours: 1, dplus: 0 }, "1 h · R · 8×200 m"],
  ])("whenSessionText_thenAmountsThenLabel %#", (session, expected) => {
    // Given
    const input = session;

    // When
    const text = sessionText(input);

    // Then
    expect(text).toBe(expected);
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
      ["daniels: 1 h · R · 8×200 m récup 200 m trot", "renfo: Base A"],
      ["renfo: Base B"],
      ["longue: 2 h 15 · 700 D+"],
    ]);
  });

  it("whenWeekBlocks_thenRunBlocksCarryTheirAmounts", () => {
    // Given
    const week = planWeek(1);

    // When
    const amounts = weekBlocks(week).map((block) => block.amount);

    // Then
    expect(amounts).toEqual([week.quality, undefined, { label: "", hours: 2.25, dplus: 700 }]);
  });

  it("whenWeekBlocks_thenAloneSessionStaysApartFromTheDanielsSession", () => {
    // Given
    const week = planWeek(30); // [Affûtage A légère, Spécifique haut du corps]

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => item.text))).toEqual([
      ["1 h · T · 4×1 km récup 1'", "Affûtage A légère"],
      ["Spécifique haut du corps"],
      ["4 h · 1500 D+"],
    ]);
  });

  it("whenWeekBlocks_thenLongRunCarriesItsNutrition", () => {
    // Given
    const week = planWeek(30);

    // When
    const long = weekBlocks(week).at(-1)!.items[0];

    // Then
    expect(long).toEqual({ kind: "longue", text: "4 h · 1500 D+", detail: "80 g/h" });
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
