import React from "react";
import { Box, Group, Stack, Text, UnstyledButton } from "@mantine/core";
import type { AlertLevel } from "~/utils/alerts";
import { formatHoursMinutes } from "~/utils/formatters";
import { Card } from "./ui";

export type SeasonColumn = {
  monday: string;
  label: string;
  // Planned hours; undefined without a plan.
  planned?: number;
  done: number;
  // null for weeks to come (dashed cell).
  level: AlertLevel | null;
  current: boolean;
  tag?: string;
};

export type Phase = { name: string; weeks: number };

const CELL_BG: Record<AlertLevel, string> = {
  ok: "var(--jc-cell-ok)",
  orange: "var(--jc-cell-orange)",
  red: "var(--jc-cell-red)",
};

const BAR_HEIGHT = 120;
// Labels are kept readable: every other one above this many weeks.
const ALL_LABELS_UP_TO = 34;

/**
 * Hours per week: a wide pale bar for the plan and a thin accent bar for what was done, a row of alert cells, the week
 * labels and the plan's phases, all on the same columns. Clicking a week opens it.
 */
export function SeasonWeeks({
  columns,
  phases,
  onOpen,
}: {
  columns: SeasonColumn[];
  phases?: Phase[];
  onOpen: (monday: string) => void;
}) {
  const withPlan = columns.some((column) => column.planned !== undefined);
  const top = Math.max(12, ...columns.map((column) => Math.max(column.planned ?? 0, column.done)));
  const height = (hours: number) => `${Math.round((Math.min(hours, top) / top) * BAR_HEIGHT)}px`;
  const sparse = columns.length > ALL_LABELS_UP_TO;
  const row = { display: "flex", gap: 4 } as const;

  return (
    <Card px={20} py={18}>
      <Stack gap={10}>
        <Box style={{ overflowX: "auto" }}>
          <Stack gap={6} miw={Math.max(900, columns.length * 22)}>
            <Box
              h={BAR_HEIGHT}
              style={{ ...row, alignItems: "flex-end", borderBottom: "1px solid var(--mantine-color-default-border)" }}
            >
              {columns.map((column) => (
                <UnstyledButton
                  key={column.monday}
                  aria-label={column.label}
                  title={[
                    column.label,
                    formatHoursMinutes(column.done) +
                      (column.planned === undefined ? "" : ` / ${formatHoursMinutes(column.planned)}`),
                  ].join(" · ")}
                  onClick={() => onOpen(column.monday)}
                  pos="relative"
                  h={BAR_HEIGHT}
                  style={{
                    flex: 1,
                    borderRadius: 4,
                    boxShadow: column.current ? "0 0 0 2px var(--jc-accent)" : "none",
                  }}
                >
                  {column.planned !== undefined && (
                    <Box
                      pos="absolute"
                      left={0}
                      right={0}
                      bottom={0}
                      h={height(column.planned)}
                      bg="var(--jc-planned)"
                      style={{ borderRadius: "3px 3px 0 0", opacity: 0.45 }}
                    />
                  )}
                  <Box
                    pos="absolute"
                    bottom={0}
                    h={height(column.done)}
                    bg="var(--jc-accent)"
                    style={{
                      left: withPlan ? "22%" : "12%",
                      right: withPlan ? "22%" : "12%",
                      borderRadius: "3px 3px 0 0",
                    }}
                  />
                </UnstyledButton>
              ))}
            </Box>
            <Box style={row}>
              {columns.map((column) => (
                <Box
                  key={column.monday}
                  h={16}
                  fz={9}
                  fw={700}
                  bg={column.level ? CELL_BG[column.level] : "transparent"}
                  c={column.level === "red" ? "#ffffff" : "#1f1300"}
                  style={{
                    flex: 1,
                    boxSizing: "border-box",
                    borderRadius: 3,
                    border: column.level ? "1px solid transparent" : "1px dashed var(--mantine-color-default-border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {column.level === "red" ? "!!" : column.level === "orange" ? "!" : ""}
                </Box>
              ))}
            </Box>
            <Box style={row}>
              {columns.map((column, i) => (
                <Text
                  key={column.monday}
                  fz={10}
                  lh={1.35}
                  ta="center"
                  fw={column.current ? 700 : 500}
                  c={column.current ? "var(--jc-accent)" : "dimmed"}
                  style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "visible" }}
                >
                  {!sparse || i % 2 === 0 || column.current ? column.label : " "}
                  {column.tag && (
                    <>
                      <br />
                      <Text span inherit fw={700}>
                        {column.tag}
                      </Text>
                    </>
                  )}
                </Text>
              ))}
            </Box>
            {phases && phases.length > 0 && (
              <Box style={row}>
                {phases.map((phase, i) => (
                  <Text
                    key={i}
                    fz={11}
                    fw={600}
                    c="dimmed"
                    pt={4}
                    truncate
                    style={{
                      flexGrow: phase.weeks,
                      flexBasis: 0,
                      minWidth: 0,
                      borderTop: "2px solid var(--mantine-color-default-border)",
                    }}
                  >
                    {phase.name}
                  </Text>
                ))}
              </Box>
            )}
          </Stack>
        </Box>
        <Group gap={14} fz={12} c="dimmed">
          <Legend color="var(--jc-accent)" label="Fait" />
          {withPlan && <Legend color="var(--jc-planned)" label="Prévu" opacity={0.45} />}
        </Group>
      </Stack>
    </Card>
  );
}

function Legend({ color, label, opacity = 1 }: { color: string; label: string; opacity?: number }) {
  return (
    <Group gap={6} wrap="nowrap">
      <Box w={12} h={12} bg={color} style={{ borderRadius: 3, opacity }} />
      <Text span inherit>
        {label}
      </Text>
    </Group>
  );
}
