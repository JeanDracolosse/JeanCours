import React from "react";
import { useMantineTheme } from "@mantine/core";
import type { Point } from "highcharts";
import type { MetricValue } from "~/interfaces";
import ChartDraw from "./chart";
import { useChartBase } from "./useChartBase";

/**
 * A small single-series chart for a tile: no legend (the tile's title names it), no y labels, tooltip on hover.
 * @param props.categories x labels (e.g. day initials).
 * @param props.tooltipLabels One label per point for the tooltip (e.g. full dates).
 */
export default function Sparkline({
  categories,
  tooltipLabels,
  data,
  type,
  format,
}: {
  categories: string[];
  tooltipLabels?: string[];
  data: MetricValue[];
  type: "line" | "column";
  format: (value: number) => string;
}) {
  const theme = useMantineTheme();
  const { base, shade } = useChartBase();

  const options: Highcharts.Options = {
    ...base,
    chart: { ...base.chart, type, height: 90, spacing: [6, 4, 2, 4] },
    tooltip: {
      ...base.tooltip,
      formatter: function (this: Point) {
        const label = tooltipLabels?.[this.index] ?? categories[this.index];
        return `${label} : <b>${this.y === null || this.y === undefined ? "–" : format(this.y)}</b>`;
      },
    },
    xAxis: { ...base.xAxis, categories },
    yAxis: { ...base.yAxis, labels: { enabled: false }, gridLineWidth: 0 },
    series: [{ type, color: theme.colors.chart2Color[shade], data }],
  };

  return <ChartDraw options={options} />;
}
