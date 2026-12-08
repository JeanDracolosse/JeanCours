import { useComputedColorScheme, useMantineTheme } from "@mantine/core";

/**
 * Shared look of the dashboard charts: transparent background, recessive axes and grid, site font, hover tooltip.
 * The color scheme is read on the first client render (charts only draw on the client), so a dark theme never
 * redraws the charts after hydration.
 * @returns Highcharts options to spread first, and the theme shade (6 light, 8 dark) for series colors.
 */
export function useChartBase(): { base: Highcharts.Options; shade: number } {
  const theme = useMantineTheme();
  const shade = useComputedColorScheme("light", { getInitialValueInEffect: false }) === "dark" ? 8 : 6;
  const muted = "var(--mantine-color-dimmed)";
  const grid = "light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-5))";
  return {
    shade,
    base: {
      chart: { backgroundColor: "transparent", style: { fontFamily: theme.fontFamily }, spacing: [8, 4, 4, 4] },
      title: { text: "" },
      credits: { enabled: false },
      accessibility: { enabled: false },
      legend: { enabled: false, itemStyle: { color: "var(--mantine-color-text)", fontWeight: "normal" } },
      tooltip: {
        outside: true,
        backgroundColor: "var(--mantine-color-body)",
        borderColor: grid,
        style: { color: "var(--mantine-color-text)" },
      },
      xAxis: { lineColor: grid, tickLength: 0, labels: { style: { color: muted, fontSize: "11px" } } },
      yAxis: { title: { text: "" }, gridLineColor: grid, labels: { style: { color: muted, fontSize: "11px" } } },
      plotOptions: {
        series: { animation: false, states: { inactive: { opacity: 1 } } },
        column: { borderWidth: 0, borderRadius: 3, pointPadding: 0.08, groupPadding: 0.04 },
        line: { lineWidth: 2, marker: { radius: 3 } },
      },
    },
  };
}

/**
 * The base x axis with categories and their labels.
 * @param axisLabel Turns a category (e.g. an ISO Monday) into its axis label.
 */
export function categoryAxis(
  base: Highcharts.Options,
  categories: string[],
  axisLabel: (category: string) => string
): Highcharts.XAxisOptions {
  const axis = base.xAxis as Highcharts.XAxisOptions;
  return {
    ...axis,
    categories,
    labels: {
      ...axis.labels,
      formatter: function () {
        return axisLabel(String(this.value));
      },
    },
  };
}

/**
 * The base series options, clickable when `onClick` is given: it gets the clicked category.
 */
export function clickableSeries(
  base: Highcharts.Options,
  onClick?: (category: string) => void
): NonNullable<NonNullable<Highcharts.Options["plotOptions"]>["series"]> {
  return {
    ...base.plotOptions?.series,
    cursor: onClick ? "pointer" : undefined,
    events: onClick
      ? {
          click: function (this: Highcharts.Series, event: Highcharts.SeriesClickEventObject) {
            onClick(String(this.chart.xAxis[0].categories[event.point.x]));
          },
        }
      : undefined,
  };
}
