// One card per metric of the backend, and the sections that group them. Everything shown comes from the metric.
import React from "react";
import { BarChart, type ChartReferenceLineProps, LineChart } from "@mantine/charts";
import { Badge, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import type { Level, Metric, MetricGroup } from "~/interfaces";
import { activeThreshold } from "~/utils/dashboard";
import { Card, levelColor, SectionLabel } from "./ui";

const GROUPS: MetricGroup[] = ["Charge", "Fatigue", "Semaine", "Intensité"];
// Drawn as a line; every other metric as bars.
const LINES = new Set(["tsb", "ramp", "vfc", "pace", "hr", "rpe"]);
const ZONES = ["Z1", "Z2", "Z3", "Z4", "Z5"];
const ZONE_SHADES = [2, 4, 6, 8, 9];

// A point's x: a weekday on the week page, a date on the season page.
const tick = (daily: boolean) => (x: string) =>
  new Date(`${x}T00:00:00Z`).toLocaleDateString(
    "fr-FR",
    daily ? { weekday: "short", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" }
  );

const lineColor = (level: Level) => (level === "red" ? "red.6" : "orange.6");

function referenceLines(metric: Metric): ChartReferenceLineProps[] {
  const lines: ChartReferenceLineProps[] = metric.thresholds.map((line) => ({
    y: line.value,
    label: line.display,
    color: lineColor(line.level),
    strokeDasharray: "4 4",
    ifOverflow: "extendDomain",
  }));
  const { value, label } = metric.reference;
  if (value !== null)
    lines.push({
      y: value,
      label: label ?? undefined,
      color: "gray.6",
      strokeDasharray: "2 4",
      ifOverflow: "extendDomain",
    });
  return lines;
}

function MetricChart({ metric, daily }: { metric: Metric; daily: boolean }) {
  // The chart only gives values back: their display and level are looked up by value.
  const displays = new Map<number, string>();
  const levels = new Map<number, Level>();
  metric.series.forEach((point) => {
    if (point.value === null) return;
    if (point.display) displays.set(point.value, point.display);
    if (point.level) levels.set(point.value, point.level);
    point.parts?.forEach((part) => displays.set(part.value, part.display));
  });
  const common = {
    h: 180,
    dataKey: "x",
    referenceLines: referenceLines(metric),
    valueFormatter: (value: number) => displays.get(value) ?? "",
    xAxisProps: { tickFormatter: tick(daily) },
    withYAxis: false,
  };

  if (metric.id === "zones") {
    const data = metric.series.map((point) => ({
      x: point.x,
      ...Object.fromEntries(ZONES.map((zone, i) => [zone, point.parts?.[i]?.value ?? null])),
    }));
    const series = ZONES.map((zone, i) => ({ name: zone, color: `primaryColor.${ZONE_SHADES[i]}` }));
    return <BarChart {...common} data={data} series={series} type="stacked" withLegend />;
  }
  const data = metric.series.map((point) => ({ x: point.x, value: point.value }));
  const series = [{ name: "value", label: metric.label, color: "primaryColor.6" }];
  if (LINES.has(metric.id)) return <LineChart {...common} data={data} series={series} withPointLabels connectNulls />;
  return (
    <BarChart
      {...common}
      data={data}
      series={series}
      withBarValueLabel
      getBarColor={(value) => {
        const level = levels.get(value);
        return level === "red" || level === "orange" ? lineColor(level) : "primaryColor.6";
      }}
    />
  );
}

/**
 * A metric: name, what it is compared with, its value and active threshold, then its graph.
 * @param props.daily The series has one point per day (week page).
 */
export function MetricCard({ metric, daily }: { metric: Metric; daily: boolean }) {
  const threshold = activeThreshold(metric);
  return (
    <Card id={`m-${metric.id}`} level={metric.level}>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <div>
            <Text fw={700}>{metric.label}</Text>
            {metric.subtitle && (
              <Text fz="sm" c="dimmed">
                {metric.subtitle}
              </Text>
            )}
          </div>
          <Group gap="xs" wrap="nowrap">
            {metric.level === "planned" && (
              <Badge variant="light" color="gray">
                prévu
              </Badge>
            )}
            {threshold && (
              <Badge variant="light" color={levelColor(metric.level)}>
                seuil {threshold.display}
              </Badge>
            )}
            {metric.display && (
              <Text fz={20} fw={700} c={levelColor(metric.level)} style={{ whiteSpace: "nowrap" }}>
                {metric.display}
              </Text>
            )}
          </Group>
        </Group>
        <MetricChart metric={metric} daily={daily} />
      </Stack>
    </Card>
  );
}

/** One section per group (Charge, Fatigue, Semaine, Intensité), two cards per row on a computer. */
export function MetricSections({ metrics, daily }: { metrics: Metric[]; daily: boolean }) {
  return GROUPS.map((group) => {
    const cards = metrics.filter((metric) => metric.group === group);
    return (
      cards.length > 0 && (
        <React.Fragment key={group}>
          <SectionLabel>{group}</SectionLabel>
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
            {cards.map((metric) => (
              <MetricCard key={metric.id} metric={metric} daily={daily} />
            ))}
          </SimpleGrid>
        </React.Fragment>
      )
    );
  });
}
