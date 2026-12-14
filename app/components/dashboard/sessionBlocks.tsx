import React from "react";
import { Link } from "react-router";
import { Anchor, SimpleGrid, Stack, Text } from "@mantine/core";
import type { SessionBlock } from "~/utils/sessions";
import { Card, SessionTag } from "./ui";

/**
 * One card per block of sessions, no day. A click on the long run's card counts it in the « Reste » card (page state
 * only, nothing is saved).
 */
export function SessionBlocks({
  blocks,
  longDone,
  onToggleLong,
}: {
  blocks: SessionBlock[];
  longDone: boolean;
  onToggleLong: () => void;
}) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, md: blocks.length }} spacing="md">
      {blocks.map((block, i) => {
        const isLong = block.items.some((item) => item.kind === "longue");
        return (
          <Card
            key={i}
            onClick={isLong ? onToggleLong : undefined}
            style={
              isLong
                ? {
                    cursor: "pointer",
                    ...(longDone && { borderColor: "var(--mantine-primary-color-filled)", borderWidth: 2 }),
                  }
                : undefined
            }
          >
            <Stack gap="sm">
              {block.items.map((item, j) => (
                <Stack key={j} gap={4} align="flex-start">
                  <SessionTag kind={item.kind} />
                  {item.to ? (
                    <Anchor component={Link} to={item.to} fz={20} fw={700}>
                      {item.text}
                    </Anchor>
                  ) : (
                    <Text fz={20} fw={700}>
                      {item.text}
                    </Text>
                  )}
                  {item.detail && <Text c="dimmed">{item.detail}</Text>}
                </Stack>
              ))}
            </Stack>
          </Card>
        );
      })}
    </SimpleGrid>
  );
}
