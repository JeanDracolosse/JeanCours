import React from "react";
import { Anchor, Badge, Card, Group, Stack, Text } from "@mantine/core";
import { AlertOctagon, AlertTriangle } from "tabler-icons-react";
import type { Metric } from "~/interfaces";
import { activeAlerts, activeThreshold } from "~/utils/dashboard";

/** One line per metric in alert, red first, each a link to its card. Nothing when all is OK. */
export function ActiveAlerts({ metrics }: { metrics: Metric[] }) {
  const alerts = activeAlerts(metrics);
  if (alerts.length === 0) return null;
  return (
    <Card withBorder radius="md" py="xs">
      <Stack gap={4}>
        {alerts.map((metric) => {
          const color = metric.level === "red" ? "red" : "orange";
          const Icon = metric.level === "red" ? AlertOctagon : AlertTriangle;
          return (
            <Anchor key={metric.id} href={`#m-${metric.id}`} underline="never" c="inherit">
              <Group gap="sm" wrap="nowrap" py={4}>
                <Icon size={20} color={`var(--mantine-color-${color}-6)`} />
                <Text fw={600} style={{ flex: 1 }}>
                  {metric.label}
                </Text>
                <Text fw={700} c={color}>
                  {metric.display}
                </Text>
                <Badge variant="light" color={color}>
                  seuil {activeThreshold(metric)?.display}
                </Badge>
              </Group>
            </Anchor>
          );
        })}
      </Stack>
    </Card>
  );
}
