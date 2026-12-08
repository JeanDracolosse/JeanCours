import React from "react";
import { useMantineTheme } from "@mantine/core";
import type { MetricValue } from "~/interfaces";
import { formatDuration } from "~/utils/formatters";
import ChartDraw from "./chart";
import { categoryAxis, clickableSeries, useChartBase } from "./useChartBase";

/**
 * Share of time in each zone per week: columns stacked at 100 %, zone 1 at the bottom.
 * @param props.zones 5 arrays of seconds, zone 1 first, aligned with `categories`.
 * @param props.names Legend name of each zone, zone 1 first.
 */
export default function ZoneChart({
  categories,
  axisLabel,
  tooltipLabel,
  zones,
  names,
  onClick,
}: {
  categories: string[];
  axisLabel: (category: string) => string;
  tooltipLabel: (category: string) => string;
  zones: MetricValue[][];
  names: string[];
  onClick?: (category: string) => void;
}) {
  const theme = useMantineTheme();
  const { base, shade } = useChartBase();
  // Zones are ordered, so one hue from low to high effort (checked with the dataviz validator): darker with effort in
  // light mode, brighter with effort in dark mode.
  const ramp = shade === 8 ? [8, 5, 3, 2, 1] : [2, 3, 5, 8, 9];
  const colors = ramp.map((step) => theme.colors.chart5Color[step]);

  const options: Highcharts.Options = {
    ...base,
    chart: { ...base.chart, type: "column", height: 260 },
    legend: { ...base.legend, enabled: true },
    xAxis: categoryAxis(base, categories, axisLabel),
    yAxis: {
      ...base.yAxis,
      max: 100,
      labels: { ...(base.yAxis as Highcharts.YAxisOptions).labels, format: "{value} %" },
    },
    tooltip: {
      ...base.tooltip,
      shared: true,
      formatter: function () {
        const rows = [...(this.points ?? [])]
          .reverse()
          .filter((point) => point.y)
          .map(
            (point) =>
              `<span style="color:${point.color}">●</span> ${point.series.name} : <b>${Math.round(point.percentage ?? 0)} %</b> (${formatDuration(point.y ?? 0)})`
          );
        return [tooltipLabel(String(this.x)), ...rows].join("<br/>");
      },
    },
    plotOptions: {
      ...base.plotOptions,
      column: { ...base.plotOptions?.column, stacking: "percent", borderRadius: 0 },
      series: clickableSeries(base, onClick),
    },
    // Highcharts stacks the first series on top: zone 5 first so zone 1 sits at the bottom.
    series: zones
      .map((values, i) => ({
        type: "column" as const,
        name: names[i],
        color: colors[i],
        data: values.map((value) => value ?? 0),
        legendIndex: i,
      }))
      .reverse(),
  };

  return <ChartDraw options={options} />;
}
