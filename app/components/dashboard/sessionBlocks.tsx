import React from "react";
import { Box, Stack, Text } from "@mantine/core";
import type { SessionBlock } from "~/utils/sessions";
import { Card, CardGrid, SessionTag } from "./ui";

/** One card per block of sessions, no day, no done state. `quiet` is the smaller look of next week. */
export function SessionBlocks({ blocks, quiet }: { blocks: SessionBlock[]; quiet?: boolean }) {
  return (
    <Box style={{ opacity: quiet ? 0.85 : 1 }}>
      <CardGrid min={quiet ? 220 : 240} gap={quiet ? 12 : 16}>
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
      </CardGrid>
    </Box>
  );
}
