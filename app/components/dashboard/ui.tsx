// Small shared pieces of the pages.
import React from "react";
import { Badge, Card as MantineCard, type CardProps, Text } from "@mantine/core";
import type { Level } from "~/interfaces";
import type { SessionKind } from "~/utils/sessions";

/** Short section title in small capitals (SÉANCES, ALERTES…). */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text fz={11} fw={700} tt="uppercase" c="dimmed" pt={4} style={{ letterSpacing: "0.06em" }}>
      {children}
    </Text>
  );
}

/** Mantine color of an alert level; none when ok or unjudged. */
export const levelColor = (level: Level | null) => (level === "red" || level === "orange" ? level : undefined);

/** A bordered card; orange or red border for a metric in alert. */
export function Card({
  level = null,
  children,
  ...props
}: CardProps & { id?: string; level?: Level | null; onClick?: () => void; children: React.ReactNode }) {
  const color = levelColor(level);
  return (
    <MantineCard
      withBorder
      radius="md"
      style={color ? { borderColor: `var(--mantine-color-${color}-6)`, borderWidth: 2 } : undefined}
      {...props}
    >
      {children}
    </MantineCard>
  );
}

const TAGS: Record<SessionKind, { label: string; color: string }> = {
  daniels: { label: "Daniels", color: "teal" },
  renfo: { label: "Renfo", color: "indigo" },
  longue: { label: "Longue", color: "blue" },
  footing: { label: "Footing", color: "gray" },
};

/** Colored tag of a session kind. */
export function SessionTag({ kind }: { kind: SessionKind }) {
  return (
    <Badge variant="light" color={TAGS[kind].color}>
      {TAGS[kind].label}
    </Badge>
  );
}
