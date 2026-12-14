// The plan's sessions as the pages show them: grouped in blocks, no day attached, texts as the file writes them.
import type { PlanWeek } from "~/interfaces";
import { strengthFamily, strengthVersion } from "./planFile";

export type SessionKind = "daniels" | "renfo" | "longue" | "footing";

// `to`: where the session is written out in full (strength sessions only). `detail`: the long run's nutrition.
export type SessionItem = { kind: SessionKind; text: string; to?: string; detail?: string };

/**
 * A strength session on the renfo page: its version's tab, scrolled to its card.
 * @example renfoPath("B_haut-3") → "/renfo?version=3#renfo-B_haut-3"
 */
export const renfoPath = (id: string) => `/renfo?version=${strengthVersion(id) ?? 0}#renfo-${id}`;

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
 * The blocks of a plan week: the Daniels session with séance A the same evening (as in the week template), séance B
 * alone, then the long run (a back-to-back is one block). Strength sessions show their id, as in the file.
 */
export function weekBlocks(week: PlanWeek): SessionBlock[] {
  const strength = (id: string): SessionItem => ({ kind: "renfo", text: id, to: renfoPath(id) });
  // « B-3 » and « B_haut-3 ».
  const isB = (id: string) => /^B(_|$)/.test(strengthFamily(id));
  // Séance A and its replacements (mixte, A légère) go with the Daniels session.
  const evening = week.strength.filter((id) => !isB(id)).map(strength);
  const separate = week.strength.filter(isB).map(strength);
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
