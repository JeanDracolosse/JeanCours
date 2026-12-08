import React from "react";
import { SimpleGrid, Stack, Text } from "@mantine/core";
import ChartCard from "~/components/chart/chartCard";
import TrendChart from "~/components/chart/trendChart";
import ZoneChart from "~/components/chart/zoneChart";
import type { ChartGroup, ChartSpec, DataSeriesType } from "~/interfaces";

type Axis = {
  categories: string[];
  axisLabel: (category: string) => string;
  tooltipLabel: (category: string) => string;
  onClick?: (category: string) => void;
};

// 6 small charts in 3 × 2, 4 in 2 × 2, 3 in a row.
const COLUMNS: Record<number, Record<string, number>> = {
  6: { base: 1, sm: 2, lg: 3 },
  4: { base: 1, md: 2 },
  3: { base: 1, md: 3 },
};

function SmallChart({ spec, values, axis }: { spec: ChartSpec; values: DataSeriesType; axis: Axis }) {
  const series = spec.metrics.map((metric) => values[metric.metric] ?? []);
  return (
    <div>
      <Text fw={600} fz="sm" c="dimmed" mb={4}>
        {spec.label}
      </Text>
      {spec.kind === "zones" ? (
        <ZoneChart {...axis} zones={series} names={spec.metrics.map((metric) => metric.name ?? metric.metric)} />
      ) : (
        <TrendChart {...axis} values={series[0]} metric={spec.metrics[0]} type={spec.type} />
      )}
    </div>
  );
}

/**
 * The metric cards of the season page, one small chart per metric.
 * @param props.categories x values: the ISO Mondays of `/index`.
 * @param props.values Metric values aligned with `categories`, keyed by backend metric name.
 */
export default function Charts({
  groups,
  values,
  ...axis
}: Axis & {
  groups: ChartGroup[];
  values: DataSeriesType;
}) {
  return (
    <Stack align="stretch" justify="flex-start" gap="xl">
      {groups.map((group) => (
        <ChartCard key={group.id} id={group.id} title={group.title} icon={group.icon} description={group.description}>
          <SimpleGrid cols={COLUMNS[group.charts.length] ?? { base: 1, lg: 2 }} spacing="lg" mx="xs">
            {group.charts.map((spec) => (
              <SmallChart key={spec.label} spec={spec} values={values} axis={axis} />
            ))}
          </SimpleGrid>
        </ChartCard>
      ))}
    </Stack>
  );
}
