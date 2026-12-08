import React from "react";
import { SimpleGrid, Stack, Text } from "@mantine/core";
import type { SessionBlock } from "~/utils/sessions";
import { Card, SessionTag } from "./ui";

/** One card per block of sessions, no day, no done state. `quiet` is the smaller look of next week. */
export function SessionBlocks({ blocks, quiet }: { blocks: SessionBlock[]; quiet?: boolean }) {
  return (
    <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing={quiet ? 12 : 16} style={{ opacity: quiet ? 0.85 : 1 }}>
      {blocks.map((block, i) => (
        <Card key={i} dashed={block.dashed} radius={14} py={16}>
          <Stack gap={12}>
            {block.items.map((item, j) => (
              <Stack key={j} gap={4}>
                <SessionTag kind={item.kind} />
                <Text fz={quiet ? 17 : 20} fw={700}>
                  {item.text}
                </Text>
              </Stack>
            ))}
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}
