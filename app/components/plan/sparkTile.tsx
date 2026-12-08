import React from "react";
import { Group, Paper, Text } from "@mantine/core";

/**
 * One indicator: name, big value, a small caption and status, with its small chart underneath.
 * @param props.badge Status badge (green / orange), shown next to the value.
 */
export default function SparkTile({
  title,
  value,
  caption,
  badge,
  children,
}: {
  title: string;
  value: React.ReactNode;
  caption?: React.ReactNode;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Paper withBorder radius="md" p={{ base: "xs", sm: "sm" }} miw={0}>
      <Text c="dimmed" fz={{ base: "xs", sm: "sm" }} fw={500}>
        {title}
      </Text>
      <Group gap={6} align="baseline">
        <Text fw={700} fz={{ base: 20, sm: 28 }} lh={1.2}>
          {value}
        </Text>
        {badge}
      </Group>
      {caption && (
        <Text c="dimmed" fz="xs">
          {caption}
        </Text>
      )}
      {children}
    </Paper>
  );
}
