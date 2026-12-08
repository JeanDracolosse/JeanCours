import { describe, expect, it } from "vitest";
import { PLAN } from "./plan";
import {
  bigSessions,
  danielsText,
  longRunHours,
  longText,
  remainingElevation,
  remainingFooting,
  weekBlocks,
} from "./sessions";

const planWeek = (number: number) => PLAN[number - 1];

describe("remainingFooting", () => {
  it("whenRemainingFooting_thenSubtractsDanielsAndLongRun", () => {
    // Given
    const week = planWeek(1); // 6 h, long run 2h15

    // When
    const hours = remainingFooting(week);

    // Then
    expect(hours).toBeCloseTo(2.75);
  });

  it("whenRemainingFooting_thenCountsBothRunsOfABackToBack", () => {
    // Given
    const week = planWeek(7); // 7 h 30, back-to-back 2h15 + 1h15

    // When
    const hours = remainingFooting(week);

    // Then
    expect(hours).toBeCloseTo(3);
  });

  it("whenRemainingFooting_thenNullWithoutLongRunDurationOrTimeLeft", () => {
    // Given
    const challenge = planWeek(11); // « Défi 10 km toutes les 6 h »
    const shock = planWeek(25); // 12 h, back-to-back 8h + 3h

    // When
    const results = [remainingFooting(challenge), remainingFooting(shock)];

    // Then
    expect(results).toEqual([null, null]);
  });
});

describe("remainingElevation", () => {
  it("whenRemainingElevation_thenSubtractsTheLongRunElevation", () => {
    // Given
    const week = planWeek(1); // 1500 m, long run 2h15 · 700 D+

    // When
    const meters = remainingElevation(week);

    // Then
    expect(meters).toBe(800);
  });

  it("whenRemainingElevation_thenNullWhenTheLongRunGivesNoElevation", () => {
    // Given
    const week = planWeek(7); // back-to-back 2h15 + 1h15, no D+

    // When
    const meters = remainingElevation(week);

    // Then
    expect(meters).toBeNull();
  });
});

describe("short texts", () => {
  it("whenDanielsText_thenKeepsTheSessionOnly", () => {
    // Given
    const sessions = [
      "R · 8×200 m récup 200 m trot",
      "Test 5 km en fin de semaine (option), sinon footing facile",
      "T en côte · 2×10' au seuil avec bâtons",
    ];

    // When
    const texts = sessions.map(danielsText);

    // Then
    expect(texts).toEqual(["R · 8×200 m", "Test 5 km en fin de semaine", "T en côte · 2×10′ au seuil avec bâtons"]);
  });

  it("whenLongText_thenDropsFuellingAndDescent", () => {
    // Given
    const description = "Back-to-back 3h30 (en partie de nuit) + 2h · Vercors · 70 g/h";

    // When
    const text = longText(description);

    // Then
    expect(text).toBe("Back-to-back 3h30 + 2h · Vercors");
  });

  it("whenLongRunHours_thenReadsEveryDuration", () => {
    // Given
    const descriptions = [
      "Back-to-back 2h15 + 1h15 · 40 g/h",
      "10-12h nuit + jour · 4000 D+",
      "30 km route dont 10 km M",
    ];

    // When
    const hours = descriptions.map(longRunHours);

    // Then
    expect(hours).toEqual([[2.25, 1.25], [11], []]);
  });
});

describe("weekBlocks", () => {
  it("whenWeekBlocks_thenGroupsDanielsWithSeanceA", () => {
    // Given
    const week = planWeek(1);

    // When
    const blocks = weekBlocks(week);

    // Then
    expect(blocks.map((block) => block.items.map((item) => `${item.kind}: ${item.text}`))).toEqual([
      ["daniels: R · 8×200 m", "renfo: A · 50 min"],
      ["renfo: B · 45 min"],
      ["longue: 2h15 · 700 D+"],
      ["footing: ≈ 2 h 45 · 800 D+"],
    ]);
    expect(blocks[3].dashed).toBe(true);
  });
});

describe("bigSessions", () => {
  it("whenBigSessions_thenListsTheNextBigOnes", () => {
    // Given
    const afterWeek = 14;

    // When
    const sessions = bigSessions(afterWeek);

    // Then
    expect(sessions.map((session) => [session.week, session.item.kind])).toEqual([
      [15, "longue"],
      [16, "daniels"],
      [18, "longue"],
      [19, "longue"],
    ]);
  });
});
