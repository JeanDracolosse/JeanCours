import { describe, expect, it } from "vitest";
import { planFor } from "./plan";
import { renfoPath, weekBlocks } from "./sessions";

const planWeek = (number: number) => planFor(2027)!.weeks[number - 1];

describe("weekBlocks", () => {
  it("whenWeekBlocks_thenShowsTheFileTextsWithoutEstimates", () => {
    // Given
    const week = planWeek(1);

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => `${item.kind}: ${item.text}`))).toEqual([
      ["daniels: R · 8×200 m récup 200 m trot", "renfo: A-1"],
      ["renfo: B-1"],
      ["longue: 2h15 · 700 D+"],
    ]);
  });

  it("whenWeekBlocks_thenBHautStaysApartFromTheDanielsSession", () => {
    // Given
    const week = planWeek(30); // [A_legere-3, B_haut-3]

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => item.text))).toEqual([
      ["T · 4×1 km récup 1'", "A_legere-3"],
      ["B_haut-3"],
      ["4h · 1500 D+"],
    ]);
  });

  it("whenWeekBlocks_thenStrengthSessionsLinkToTheRenfoPage", () => {
    // Given
    const week = planWeek(30);

    // When
    const links = weekBlocks(week).flatMap((block) => block.items.map((item) => item.to));

    // Then
    expect(links).toEqual([
      undefined,
      "/renfo?version=3#renfo-A_legere-3",
      "/renfo?version=3#renfo-B_haut-3",
      undefined,
    ]);
  });
});

describe("renfoPath", () => {
  it("whenRenfoPath_thenSessionWithoutVersionOpensTheOtherTab", () => {
    // Given
    const id = "gainage";

    // When
    const path = renfoPath(id);

    // Then
    expect(path).toBe("/renfo?version=0#renfo-gainage");
  });
});
