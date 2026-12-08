import React from "react";
import { Box, Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { type Alert, ALERT_GROUPS, alertDef, type AlertLevel, type AlertThresholds, redFirst } from "~/utils/alerts";
import { Gauge } from "./gauge";
import { Card, CardGrid, Note, SectionLabel } from "./ui";

const note = (alert: Alert) => (alert.asleep ? "veille" : alert.masked ? "masqué" : null);

/** What the alert compares the week to, after its name (« vs moy. 4 sem. »). */
function Reference({ alert }: { alert: Alert }) {
  const reference = alertDef(alert.id).reference;
  return (
    reference && (
      <Text span ml={8} fz={12} fw={400} c="dimmed">
        {reference}
      </Text>
    )
  );
}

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
  const hot = redFirst(alerts.filter((alert) => alert.level !== "ok"));
  const quiet = alerts.filter((alert) => alert.level === "ok");
  return (
    <Stack gap={16}>
      {hot.length > 0 && (
        <CardGrid min={300}>
          {hot.map((alert) => (
            <Card key={alert.id} level={alert.level} px={20} py={18}>
              <Stack gap={10}>
                <Title order={3} fz={18}>
                  {alertDef(alert.id).label}
                  <Reference alert={alert} />
                </Title>
                <Gauge alert={alert} thresholds={thresholds} size="lg" />
                <Strip levels={history[alert.id] ?? []} />
              </Stack>
            </Card>
          ))}
        </CardGrid>
      )}
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing={16} style={{ alignItems: "start" }}>
        {ALERT_GROUPS.map((group) => {
          const list = quiet.filter((alert) => alertDef(alert.id).group === group);
          return (
            list.length > 0 && (
              <Stack key={group} gap={8}>
                <SectionLabel>{group}</SectionLabel>
                {list.map((alert) => (
                  <Card key={alert.id} px={16} pt={12} pb={8}>
                    <Text fz={14} fw={600}>
                      {alertDef(alert.id).label}
                      <Reference alert={alert} />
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
