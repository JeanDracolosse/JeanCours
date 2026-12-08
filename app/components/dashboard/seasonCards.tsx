import React from "react";
import { Group, SimpleGrid, Stack, Text, UnstyledButton } from "@mantine/core";
import { type Alert, alertDef, formatAlertValue, type WeekStatus } from "~/utils/alerts";
import type { SessionItem } from "~/utils/sessions";
import { Card, levelColor, SessionTag, StatusPill } from "./ui";

/** The next big sessions of the plan; clicking one opens its week. */
export function UpcomingCards({
  sessions,
  onOpen,
}: {
  sessions: { label: string; monday: string; item: SessionItem }[];
  onOpen: (monday: string) => void;
}) {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing={16}>
      {sessions.map((session, i) => (
        <UnstyledButton key={i} onClick={() => onOpen(session.monday)} style={{ display: "flex" }}>
          <Card py={16} style={{ flex: 1 }}>
            <Stack gap={6}>
              <Text fz={12} fw={600} c="dimmed">
                {session.label}
              </Text>
              <SessionTag kind={session.item.kind} />
              <Text fz={18} fw={700}>
                {session.item.text}
              </Text>
            </Stack>
          </Card>
        </UnstyledButton>
      ))}
    </SimpleGrid>
  );
}

export type AlertWeek = { label: string; monday: string; status: WeekStatus; alerts: Alert[] };

/** One tinted card per week in orange or red: each alert raised with its value. */
export function SeasonAlertCards({ weeks, onOpen }: { weeks: AlertWeek[]; onOpen: (monday: string) => void }) {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing={16}>
      {weeks.map((week) => (
        <UnstyledButton key={week.monday} onClick={() => onOpen(week.monday)} style={{ display: "flex" }}>
          <Card level={week.status === "stop" ? "red" : "orange"} py={16} style={{ flex: 1 }}>
            <Stack gap={10}>
              <Group justify="space-between" gap={8} wrap="nowrap">
                <Text fz={18} fw={700}>
                  {week.label}
                </Text>
                <StatusPill status={week.status} small />
              </Group>
              {week.alerts.map((alert) => {
                const def = alertDef(alert.id);
                return (
                  <Group key={alert.id} justify="space-between" align="baseline" gap={8} wrap="nowrap">
                    <Text fz={14} fw={600}>
                      {def.label}
                    </Text>
                    <Text fz={20} fw={700} c={levelColor(alert.level)} style={{ whiteSpace: "nowrap" }}>
                      {alert.value === null ? "—" : formatAlertValue(def.kind, alert.value)}
                    </Text>
                  </Group>
                );
              })}
            </Stack>
          </Card>
        </UnstyledButton>
      ))}
    </SimpleGrid>
  );
}
