import React from "react";
import { Box, Group, Progress, Stack, Text } from "@mantine/core";
import { Card } from "./ui";

const percent = (ratio: number) => `${(Math.min(1, Math.max(0, ratio)) * 100).toFixed(1)}%`;

/**
 * A total done against the plan's target, with a progress bar. `planned` (0-1) adds the « prévu à date » tick.
 */
export function ProgressCard({
  label,
  done,
  target,
  ratio,
  planned,
}: {
  label: string;
  done: React.ReactNode;
  target: React.ReactNode;
  ratio: number;
  planned?: number;
}) {
  return (
    <Card>
      <Stack gap={8}>
        <Group justify="space-between" align="baseline" gap={8} wrap="nowrap">
          <Text fw={600} c="dimmed">
            {label}
          </Text>
          <Text fz={20} fw={700} style={{ whiteSpace: "nowrap" }}>
            {done}{" "}
            <Text span fz="sm" c="dimmed">
              / {target}
            </Text>
          </Text>
        </Group>
        <Box pos="relative">
          <Progress value={Math.min(100, Math.max(0, ratio * 100))} />
          {planned !== undefined && (
            <>
              <Box
                pos="absolute"
                top={-3}
                w={2}
                h={14}
                bg="var(--mantine-color-text)"
                style={{ left: percent(planned), marginLeft: -1 }}
              />
              <Text
                span
                fz={11}
                c="dimmed"
                mt={4}
                style={{ display: "inline-block", marginLeft: percent(planned), transform: "translateX(-50%)" }}
              >
                prévu
              </Text>
            </>
          )}
        </Box>
      </Stack>
    </Card>
  );
}
