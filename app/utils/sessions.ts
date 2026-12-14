// The plan's sessions as the pages show them: grouped in blocks, no day attached, texts as the file writes them.
import type { PlanWeek } from "~/interfaces";

export type SessionKind = "daniels" | "renfo" | "longue" | "footing";

// `to`: where the session is written out in full (strength sessions only). `detail`: the long run's nutrition.
export type SessionItem = { kind: SessionKind; text: string; to?: string; detail?: string };

/**
 * Hours and D+ written in a long run's label: every « 2h15 » adds up (back-to-back), « 700 D+ » is the elevation.
 * @example longRunAmount("2h15 · 700 D+") → { hours: 2.25, dplus: 700 }
 */
export function longRunAmount(label: string): { hours: number; dplus: number } {
  const hours = [...label.matchAll(/(\d+)h(\d{2})?/g)].reduce(
    (total, [, h, m]) => total + Number(h) + Number(m ?? 0) / 60,
    0
  );
  return { hours, dplus: Number(label.match(/(\d+)\s*D\+/)?.[1] ?? 0) };
}

// Sessions done together.
export type SessionBlock = { items: SessionItem[] };

/**
 * The blocks of a plan week: the Daniels session with its strength sessions the same evening, each other strength
 * session alone, then the long run (a back-to-back is one block). Strength sessions show their name, as in the file.
 */
export function weekBlocks(week: PlanWeek): SessionBlock[] {
  // Links to its card on the renfo page, whose id is the name.
  const strength = (name: string): SessionItem => ({
    kind: "renfo",
    text: name,
    to: `/renfo#${encodeURIComponent(name)}`,
  });
  const evening = week.quality_strength.map(strength);
  const separate = week.strength.map(strength);
  return [
    {
      items: [{ kind: week.quality_type ? "daniels" : "footing", text: week.quality_session }, ...evening],
    },
    ...separate.map((item) => ({ items: [item] })),
    {
      items: [
        {
          kind: "longue" as const,
          text: week.long_description,
          ...(week.long_nutrition && { detail: week.long_nutrition }),
        },
      ],
    },
  ];
}
