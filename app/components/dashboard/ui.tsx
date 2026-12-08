// Small shared pieces of the week and season pages.
import React from "react";
import { Box, Paper, type PaperProps, Text } from "@mantine/core";
import type { AlertLevel, WeekStatus } from "~/utils/alerts";
import type { SessionKind } from "~/utils/sessions";

/**
 * A grid of cards with as many columns of at least `min` px as fit. The cards stretch to fill the row, unless `fill`
 * keeps empty columns (a lone card stays card-sized).
 */
export function CardGrid({
  min,
  gap = 16,
  fill,
  children,
}: {
  min: number;
  gap?: number;
  fill?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${fill ? "auto-fill" : "auto-fit"}, minmax(min(${min}px, 100%), 1fr))`,
        gap,
        alignItems: "stretch",
      }}
    >
      {children}
    </Box>
  );
}

/** Short section title in small capitals (SÉANCES, ALERTES…). */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text fz={11} fw={700} tt="uppercase" c="dimmed" pt={4} style={{ letterSpacing: "0.06em" }}>
      {children}
    </Text>
  );
}

const TINTS: Record<AlertLevel, { bg?: string; border: string }> = {
  ok: { border: "1px solid var(--mantine-color-default-border)" },
  orange: { bg: "var(--jc-bg-orange)", border: "2px solid var(--jc-border-orange)" },
  red: { bg: "var(--jc-bg-red)", border: "2px solid var(--jc-border-red)" },
};

/** A card, tinted with the color of an alert level. */
export function Card({
  level = "ok",
  dashed,
  style,
  children,
  ...props
}: PaperProps & { id?: string; level?: AlertLevel; dashed?: boolean; children: React.ReactNode }) {
  const tint = TINTS[level];
  return (
    <Paper
      radius={12}
      px={18}
      py={14}
      bg={dashed ? "transparent" : tint.bg}
      style={{ border: dashed ? "2px dashed var(--mantine-color-default-border)" : tint.border, ...style }}
      {...props}
    >
      {children}
    </Paper>
  );
}

export const levelColor = (level: AlertLevel) =>
  level === "red" ? "var(--jc-text-red)" : level === "orange" ? "var(--jc-text-orange)" : "var(--mantine-color-text)";

const STATUS = {
  ok: { label: "OK", bg: "var(--jc-pill-ok)", fg: "var(--jc-pill-on-ok)", icon: "m5 12 5 5 9-10" },
  vigilance: {
    label: "Vigilance",
    bg: "var(--jc-pill-orange)",
    fg: "var(--jc-pill-on-orange)",
    icon: "M12 3 2 20h20z M12 10v4 M12 17h.01",
  },
  stop: {
    label: "Stop",
    bg: "var(--jc-pill-red)",
    fg: "var(--jc-pill-on-red)",
    icon: "M8 2h8l6 6v8l-6 6H8l-6-6V8z M8 12h8",
  },
};

/** OK, Vigilance or Stop, with its icon. */
export function StatusPill({ status, small }: { status: WeekStatus; small?: boolean }) {
  const { label, bg, fg, icon } = STATUS[status];
  return (
    <Box
      component="span"
      display="inline-flex"
      px={small ? 12 : 14}
      py={small ? 3 : 5}
      bg={bg}
      c={fg}
      fz={small ? 12 : 15}
      fw={700}
      style={{ alignItems: "center", gap: 8, borderRadius: 999, whiteSpace: "nowrap" }}
    >
      {!small && (
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={icon} />
        </svg>
      )}
      {label}
    </Box>
  );
}

const TAG_LABELS: Record<SessionKind, string> = {
  daniels: "Daniels",
  renfo: "Renfo",
  longue: "Longue",
  footing: "Footing",
};

/** Colored tag of a session kind. */
export function SessionTag({ kind }: { kind: SessionKind }) {
  return (
    <Box
      component="span"
      px={10}
      py={2}
      fz={12}
      fw={700}
      bg={`var(--jc-tag-${kind}-bg)`}
      c={`var(--jc-tag-${kind})`}
      style={{ alignSelf: "flex-start", borderRadius: 999 }}
    >
      {TAG_LABELS[kind]}
    </Box>
  );
}

/** Small dashed label next to an alert name (« masqué », « veille »). */
export function Note({ children }: { children: React.ReactNode }) {
  return (
    <Box
      component="span"
      ml={8}
      px={8}
      py={1}
      fz={11}
      fw={600}
      c="dimmed"
      style={{ border: "1px dashed var(--mantine-color-dimmed)", borderRadius: 999, verticalAlign: "middle" }}
    >
      {children}
    </Box>
  );
}
