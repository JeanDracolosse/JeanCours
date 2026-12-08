import React from "react";
import { useMantineTheme } from "@mantine/core";
import { useNavigate } from "react-router";
import { formatHours, formatMeters, shortDate } from "~/utils/formatters";
import { weekChartsPath } from "~/utils/isoWeek";
import { isLightWeek, RULES } from "~/utils/plan";
import type { PlanWeekProgress } from "~/utils/planProgress";
import ChartDraw from "./chart";
import { categoryAxis, clickableSeries, useChartBase } from "./useChartBase";

// Planned against done, one column pair per plan week. The legend switches between hours and elevation gain.
export default function PlanChart({ progress }: { progress: PlanWeekProgress[] }) {
  const navigate = useNavigate();
  const theme = useMantineTheme();
  const { base, shade } = useChartBase();
  const plannedColor = theme.colors.gray[shade - 3];
  const doneColor = theme.colors.chart2Color[shade];
  const text = "var(--mantine-color-text)";
  const index = progress.map((week) => week.plan.start);
  const byStart = new Map(progress.map((week) => [week.plan.start, week]));
  const clickable = clickableSeries(base, (monday) => navigate(weekChartsPath(monday)));

  const options: Highcharts.Options = {
    ...base,
    chart: { ...base.chart, type: "column", height: 320 },
    legend: { ...base.legend, enabled: true },
    xAxis: {
      ...categoryAxis(base, index, shortDate),
      // Light weeks in the background.
      plotBands: progress.flatMap((week, i) =>
        isLightWeek(week.plan)
          ? [
              {
                from: i - 0.5,
                to: i + 0.5,
                color: "light-dark(var(--mantine-color-gray-1), var(--mantine-color-dark-5))",
              },
            ]
          : []
      ),
    },
    yAxis: { ...base.yAxis, labels: { ...(base.yAxis as Highcharts.YAxisOptions).labels, enabled: false } },
    tooltip: {
      ...base.tooltip,
      shared: true,
      formatter: function () {
        const week = byStart.get(String(this.x));
        if (!week) return "";
        // The tooltip follows the measure shown: hours unless the D+ series is visible.
        const elevation = this.points?.[0]?.series.chart.get("elevation") as Highcharts.Series | undefined;
        const hours = !elevation?.visible;
        const head = `Semaine ${week.plan.week} · ${week.plan.week_type_label} · ${shortDate(week.plan.start)}`;
        const done = hours ? week.doneHours : week.doneElevation;
        const planned = hours ? week.plan.run_hours : week.plan.elevation_gain_m;
        const format = hours ? formatHours : formatMeters;
        return `${head}<br/>Prévu : <b>${format(planned)}</b><br/>Fait : <b>${done === undefined ? "–" : format(done)}</b>`;
      },
    },
    plotOptions: {
      ...base.plotOptions,
      column: { ...base.plotOptions?.column, grouping: true },
      series: {
        ...clickable,
        events: {
          ...clickable.events,
          // One measure at a time: showing hours hides D+ and back (their linked series follow).
          show: function () {
            const other = this.options.id === "hours" ? "elevation" : "hours";
            (this.chart.get(other) as Highcharts.Series | undefined)?.hide();
          },
          // Clicking the measure already shown would leave the chart empty: ignore it.
          legendItemClick: function () {
            return !this.visible;
          },
        },
      },
    },
    // Every series has an id and no `index`: an update matches series by id, so a re-render keeps them in place.
    // Array order is the drawing order: planned before done in each pair.
    series: [
      {
        type: "column",
        id: "hoursPlanned",
        linkedTo: "hours",
        name: "Heures prévues",
        color: plannedColor,
        data: progress.map((week) => week.plan.run_hours),
      },
      {
        type: "column",
        id: "hours",
        name: "Heures (prévu / fait)",
        color: doneColor,
        data: progress.map((week) => (week.doneHours === undefined ? null : week.doneHours)),
      },
      // Weekly cap from the plan rules, shown with the hours only.
      {
        type: "line",
        id: "cap",
        linkedTo: "hours",
        name: `Plafond ${RULES.weekly_cap_hours} h`,
        color: text,
        dashStyle: "ShortDash",
        lineWidth: 1.5,
        marker: { enabled: false },
        enableMouseTracking: false,
        data: progress.map(() => RULES.weekly_cap_hours),
        dataLabels: {
          enabled: true,
          align: "left",
          formatter: function () {
            return this.index === 0 ? `plafond ${RULES.weekly_cap_hours} h` : "";
          },
          style: { color: text, textOutline: "none", fontWeight: "normal" },
        },
      },
      {
        type: "column",
        id: "elevationPlanned",
        linkedTo: "elevation",
        name: "D+ prévu",
        color: plannedColor,
        visible: false,
        data: progress.map((week) => week.plan.elevation_gain_m),
      },
      {
        type: "column",
        id: "elevation",
        name: "D+ (prévu / fait)",
        color: doneColor,
        visible: false,
        data: progress.map((week) => (week.doneElevation === undefined ? null : week.doneElevation)),
      },
    ],
  };

  return <ChartDraw options={options} />;
}
