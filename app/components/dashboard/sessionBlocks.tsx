import React from "react";
import { Link } from "react-router";
import { Anchor, SimpleGrid, Stack, Text } from "@mantine/core";
import type { SessionBlock } from "~/utils/sessions";
import { Card, SessionTag } from "./ui";

/**
 * One card per block of sessions, no day. A click on a card with hours or D+ counts it in the « Reste » card (page
 * state only, nothing is saved).
 * @param props.ticked Indexes of the ticked blocks.
 */
export function SessionBlocks({
  blocks,
  ticked,
  onToggle,
}: {
  blocks: SessionBlock[];
  ticked: number[];
  onToggle: (index: number) => void;
}) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, md: blocks.length }} spacing="md">
      {blocks.map((block, i) => {
        const tickable = Boolean(block.amount?.hours || block.amount?.dplus);
        return (
          <Card
            key={i}
            onClick={tickable ? () => onToggle(i) : undefined}
            style={
              tickable
                ? {
                    cursor: "pointer",
                    ...(ticked.includes(i) && { borderColor: "var(--mantine-primary-color-filled)", borderWidth: 2 }),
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
