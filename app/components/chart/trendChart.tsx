import React from "react";
import { useMantineTheme } from "@mantine/core";
import type { Point } from "highcharts";
import type { ChartMetric, MetricValue } from "~/interfaces";
import ChartDraw from "./chart";
import { categoryAxis, clickableSeries, useChartBase } from "./useChartBase";

/**
 * One metric over weeks (or runs): a single series on a single axis, the value on the last point only, the rest on hover.
 * @param props.values Stored values, aligned with `categories`; `metric.scale` turns them into displayed values.
 * @param props.onClick Called with the clicked category (e.g. to open that week).
 */
export default function TrendChart({
  categories,
  axisLabel,
  tooltipLabel,
  values,
  metric,
  type = "line",
  onClick,
  height = 200,
}: {
  categories: string[];
  axisLabel: (category: string) => string;
  tooltipLabel: (category: string) => string;
  values: MetricValue[];
  metric: ChartMetric;
  type?: "line" | "column";
  onClick?: (category: string) => void;
  height?: number;
}) {
  const theme = useMantineTheme();
  const { base, shade } = useChartBase();
  const scale = metric.scale ?? ((value: number) => value);
  const data = values.map((value) => (value === null || value === undefined ? null : scale(value)));
  const lastIndex = data.reduce<number>((last, value, i) => (value !== null ? i : last), -1);

  const options: Highcharts.Options = {
    ...base,
    chart: { ...base.chart, type, height },
    xAxis: categoryAxis(base, categories, axisLabel),
    yAxis: {
      ...base.yAxis,
      reversed: metric.lowerIsBetter,
      labels: {
        ...(base.yAxis as Highcharts.YAxisOptions).labels,
        formatter: function () {
          return metric.format(Number(this.value));
        },
      },
    },
    tooltip: {
      ...base.tooltip,
      formatter: function (this: Point) {
        return `${tooltipLabel(String(this.category))}<br/><b>${this.y === null || this.y === undefined ? "–" : metric.format(this.y)}</b>`;
      },
    },
    plotOptions: { ...base.plotOptions, series: clickableSeries(base, onClick) },
    series: [
      {
        type,
        color: theme.colors.chart2Color[shade],
        data,
        connectNulls: true,
        dataLabels: {
          enabled: true,
          formatter: function (this: Point) {
            return this.index === lastIndex && this.y !== null && this.y !== undefined ? metric.format(this.y) : "";
          },
          style: { color: "var(--mantine-color-text)", textOutline: "none", fontWeight: "600" },
        },
      },
    ],
  };

  return <ChartDraw options={options} />;
}
