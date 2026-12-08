import React from "react";
import { Link } from "react-router";
import { Anchor, Stack, Text } from "@mantine/core";
import type { SessionBlock } from "~/utils/sessions";
import { Card, CardGrid, SessionTag } from "./ui";

/** One card per block of sessions, no day, no done state. */
export function SessionBlocks({ blocks }: { blocks: SessionBlock[] }) {
  return (
    <CardGrid min={240}>
      {blocks.map((block, i) => (
        <Card key={i} radius={14} py={16}>
          <Stack gap={12}>
            {block.items.map((item, j) => (
              <Stack key={j} gap={4}>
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
              </Stack>
            ))}
          </Stack>
        </Card>
      ))}
    </CardGrid>
  );
}
