import React from "react";
import { Group, Stack, Text, UnstyledButton } from "@mantine/core";
import { type Alert, alertDef, formatAlertValue, redFirst, type WeekStatus } from "~/utils/alerts";
import { Card, CardGrid, levelColor, StatusPill } from "./ui";

export type AlertWeek = { label: string; monday: string; status: WeekStatus; alerts: Alert[] };

/** One tinted card per week in orange or red: each alert raised with its value. */
export function SeasonAlertCards({ weeks, onOpen }: { weeks: AlertWeek[]; onOpen: (monday: string) => void }) {
  return (
    <CardGrid min={260} fill>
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
              {redFirst(week.alerts).map((alert) => {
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
    </CardGrid>
  );
}
