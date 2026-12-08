import React from "react";
import { Box, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { type Alert, ALERT_GROUPS, alertDef, type AlertLevel, type AlertThresholds } from "~/utils/alerts";
import { Gauge } from "./gauge";
import { Card, Note } from "./ui";

const note = (alert: Alert) => (alert.asleep ? "veille" : alert.masked ? "masqué" : null);

const CELL_BG: Record<AlertLevel, string> = {
  ok: "var(--jc-cell-ok)",
  orange: "var(--jc-cell-orange)",
  red: "var(--jc-cell-red)",
};

/** One cell per week, « ! » for orange, « !! » for red; the current week ringed. */
function Strip({ levels }: { levels: AlertLevel[] }) {
  return (
    <Group gap={4} wrap="nowrap">
      {levels.map((level, i) => (
        <Box
          key={i}
          h={18}
          fz={10}
          fw={700}
          bg={CELL_BG[level]}
          c={level === "red" ? "#ffffff" : "#1f1300"}
          style={{
            flex: 1,
            borderRadius: 4,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: i === levels.length - 1 ? "0 0 0 2px var(--jc-accent)" : "none",
          }}
        >
          {level === "red" ? "!!" : level === "orange" ? "!" : ""}
        </Box>
      ))}
    </Group>
  );
}

/**
 * The week's alerts: orange and red ones in big tinted cards (red first) with their last 6 weeks, the others in small
 * cards by group.
 * @param history Levels of each alert over the last 6 weeks, the current week last.
 */
export function WeekAlerts({
  alerts,
  history,
  thresholds,
}: {
  alerts: Alert[];
  history: Record<string, AlertLevel[]>;
  thresholds: AlertThresholds;
}) {
  const hot = alerts
    .filter((alert) => alert.level !== "ok")
    .sort((a, b) => (a.level === "red" ? 0 : 1) - (b.level === "red" ? 0 : 1));
  const quiet = alerts.filter((alert) => alert.level === "ok");
  return (
    <Stack gap={16}>
      {hot.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing={16}>
          {hot.map((alert) => (
            <Card key={alert.id} level={alert.level} px={20} py={18}>
              <Stack gap={10}>
                <Title order={3} fz={18}>
                  {alertDef(alert.id).label}
                </Title>
                <Gauge alert={alert} thresholds={thresholds} size="lg" />
                <Strip levels={history[alert.id] ?? []} />
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing={16} style={{ alignItems: "start" }}>
        {ALERT_GROUPS.map((group) => {
          const list = quiet.filter((alert) => alertDef(alert.id).group === group);
          return (
            list.length > 0 && (
              <Stack key={group} gap={8}>
                <Text fz={11} fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: "0.06em" }}>
                  {group}
                </Text>
                {list.map((alert) => (
                  <Card key={alert.id} px={16} pt={12} pb={8}>
                    <Text fz={14} fw={600}>
                      {alertDef(alert.id).label}
                      {note(alert) && <Note>{note(alert)}</Note>}
                    </Text>
                    <Gauge alert={alert} thresholds={thresholds} />
                  </Card>
                ))}
              </Stack>
            )
          );
        })}
      </SimpleGrid>
    </Stack>
  );
}

const PLANNED_LABELS: Record<string, string> = { hours: "Heures prévues", dplus: "D+ prévu", long: "Longue prévue" };

/** Next week's planned peaks above a threshold, one tinted card each. */
export function NextWeekWarnings({ alerts, thresholds }: { alerts: Alert[]; thresholds: AlertThresholds }) {
  return alerts.map((alert) => (
    <Card key={alert.id} level={alert.level} px={20} py={16}>
      <Group gap={24} wrap="wrap">
        <Text fz={16} fw={700} miw={120}>
          {PLANNED_LABELS[alert.id]}
        </Text>
        <Box style={{ flex: "1 1 360px" }}>
          <Gauge alert={alert} thresholds={thresholds} size="md" />
        </Box>
      </Group>
    </Card>
  ));
}
