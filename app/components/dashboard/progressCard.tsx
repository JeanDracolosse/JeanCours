import React from "react";
import { Box, Group, Stack, Text } from "@mantine/core";
import { Card } from "./ui";

const percent = (ratio: number) => `${(Math.min(1, Math.max(0, ratio)) * 100).toFixed(1)}%`;

/**
 * A total done against a target, with a progress bar. `planned` (0-1) adds a « prévu » tick; without `ratio` there is no
 * bar.
 */
export function ProgressCard({
  label,
  done,
  target,
  ratio,
  planned,
  big,
}: {
  label: string;
  done: string;
  target?: string;
  ratio?: number;
  planned?: number;
  big?: boolean;
}) {
  return (
    <Card>
      <Stack gap={8}>
        <Group justify="space-between" align="baseline" gap={8} wrap="nowrap">
          <Text fz={13} fw={600} c="dimmed">
            {label}
          </Text>
          <Text fz={big ? 22 : 18} fw={700} style={{ whiteSpace: "nowrap" }}>
            {done}{" "}
            {target && (
              <Text span fz={13} fw={500} c="dimmed">
                {target}
              </Text>
            )}
          </Text>
        </Group>
        {ratio !== undefined && (
          <Box>
            <Box pos="relative" h={12}>
              <Box
                pos="absolute"
                left={0}
                right={0}
                top={3}
                h={6}
                bg="var(--jc-zone-gray)"
                style={{ borderRadius: 3, overflow: "hidden" }}
              >
                <Box h={6} bg="var(--jc-accent)" style={{ width: percent(ratio) }} />
              </Box>
              {planned !== undefined && (
                <Box
                  pos="absolute"
                  top={0}
                  w={2}
                  h={12}
                  bg="var(--mantine-color-text)"
                  style={{ left: percent(planned), marginLeft: -1 }}
                />
              )}
            </Box>
            {planned !== undefined && (
              <Box pos="relative" h={14} fz={11} c="dimmed">
                <Box
                  component="span"
                  pos="absolute"
                  style={{ left: percent(planned), transform: "translateX(-50%)", whiteSpace: "nowrap" }}
                >
                  prévu
                </Box>
              </Box>
            )}
          </Box>
        )}
      </Stack>
    </Card>
  );
}
