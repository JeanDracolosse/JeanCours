// The plan's sessions as the pages show them: grouped in blocks, no day attached, texts as the file writes them.
import type { PlanSession, PlanWeek } from "~/interfaces";
import { formatHoursMinutes } from "./hours";

export type SessionKind = "daniels" | "renfo" | "longue" | "footing";

// `to`: where the session is written out in full (strength sessions only). `detail`: the long run's nutrition.
export type SessionItem = { kind: SessionKind; text: string; to?: string; detail?: string };

// Sessions done together. `amount`: the run session's hours and D+, counted in « Reste » once its card is clicked.
export type SessionBlock = { items: SessionItem[]; amount?: PlanSession };

/**
 * A run session's amounts, then its label.
 * @example sessionText({ label: "de nuit", hours: 6, dplus: 2500 }) → "6 h · 2500 D+ · de nuit"
 */
export const sessionText = ({ label, hours, dplus }: PlanSession) =>
  [hours && formatHoursMinutes(hours), dplus && `${dplus} D+`, label].filter(Boolean).join(" · ");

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
      items: [{ kind: week.quality_type ? "daniels" : "footing", text: sessionText(week.quality) }, ...evening],
      amount: week.quality,
    },
    ...separate.map((item) => ({ items: [item] })),
    {
      items: [
        {
          kind: "longue" as const,
          text: sessionText(week.long),
          ...(week.long_nutrition && { detail: week.long_nutrition }),
        },
      ],
      amount: week.long,
    },
  ];
}
