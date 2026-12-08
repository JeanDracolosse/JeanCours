import React from "react";
import { Text } from "@mantine/core";
import { Activity, Heartbeat, Run } from "tabler-icons-react";
import type { ChartGroup, ChartMetric, ChartSpec } from "~/interfaces";
import {
  formatBpm,
  formatDuration,
  formatHours,
  formatInteger,
  formatKm,
  formatMeters,
  formatNumber,
  formatPace,
} from "./formatters";

// First day of the current season (YYYY-MM-DD), sent as `from` to the weekly routes.
export const SEASON_START = "2026-07-20";

// One rule for every chart: one metric per chart, columns for a week's total, a line for a level or an average.
const total = (
  label: string,
  metric: Omit<ChartMetric, "aggregation"> & { aggregation?: ChartMetric["aggregation"] }
): ChartSpec => ({
  label,
  kind: "trend",
  type: "column",
  metrics: [{ aggregation: "sum", ...metric }],
});
const level = (label: string, metric: ChartMetric): ChartSpec => ({
  label,
  kind: "trend",
  type: "line",
  metrics: [metric],
});

/**
 * The season page's metric cards, grouped by theme. The loader reads the metrics and aggregations to build its
 * requests, the page renders the charts. To add a metric, add it here.
 */
function chartGroups(): ChartGroup[] {
  return [
    {
      id: "volume",
      title: "Volume",
      icon: (color, size) => <Run size={size} strokeWidth={1.5} color={color} />,
      description: (
        <Text>
          Totaux de chaque semaine. Charge (TSS) calculée à partir de la fréquence cardiaque : une heure au seuil vaut
          100.
        </Text>
      ),
      charts: [
        total("Distance", { metric: "distance", scale: (m) => m / 1000, format: formatKm }),
        total("Temps de course", { metric: "duration", scale: (s) => s / 3600, format: formatHours }),
        total("Dénivelé positif", { metric: "elevationGain", format: formatMeters }),
        total("Charge (TSS)", { metric: "tss", aggregation: "trainingLoad", format: formatInteger }),
      ],
    },
    {
      id: "form",
      title: "Forme et ressenti",
      icon: (color, size) => <Activity size={size} strokeWidth={1.5} color={color} />,
      description: (
        <Text>
          Valeurs au dernier jour de chaque semaine. Forme (CTL) : moyenne de la charge sur 42 jours ; fatigue (ATL) :
          sur 7 jours ; fraîcheur (TSB) : forme moins fatigue de la veille. Monotonie : charge moyenne des 7 jours
          divisée par son écart type. État de forme (0 à 4) et difficulté (1 à 10) : moyennes des sorties, saisies sur
          la montre.
        </Text>
      ),
      charts: [
        level("Forme (CTL)", { metric: "ctl", aggregation: "trainingLoad", format: formatInteger }),
        level("Fatigue (ATL)", { metric: "atl", aggregation: "trainingLoad", format: formatInteger }),
        level("Fraîcheur (TSB)", { metric: "tsb", aggregation: "trainingLoad", format: formatInteger }),
        level("Monotonie", { metric: "monotony", aggregation: "computed", format: formatNumber }),
        level("État de forme", {
          metric: "workoutFeel",
          aggregation: "avg",
          scale: (feel) => feel / 25,
          format: (v) => `${formatNumber(v)} / 4`,
        }),
        level("Difficulté ressentie", {
          metric: "workoutRpe",
          aggregation: "avg",
          scale: (rpe) => rpe / 10,
          format: (v) => `${formatNumber(v)} / 10`,
        }),
      ],
    },
    {
      id: "intensity",
      title: "Intensité",
      icon: (color, size) => <Heartbeat size={size} strokeWidth={1.5} color={color} />,
      description: (
        <Text>
          Allure et FC moyennes pondérées par la durée, et part du temps passé dans chaque zone de fréquence cardiaque,
          de la zone 1 (très facile) à la zone 5 (effort maximal).
        </Text>
      ),
      charts: [
        // Speed in m/s → min/km; lower is faster, so the axis is reversed.
        level("Allure moyenne", {
          metric: "averageSpeed",
          aggregation: "avg",
          scale: (speed) => 1000 / 60 / speed,
          format: formatPace,
          lowerIsBetter: true,
        }),
        level("FC moyenne", { metric: "averageHR", aggregation: "avg", format: formatBpm }),
        {
          label: "Zones de fréquence cardiaque",
          kind: "zones",
          metrics: ["très facile", "facile", "seuil", "dur", "max"].map((name, i) => ({
            metric: `hrTimeInZone_${i + 1}`,
            aggregation: "sum",
            format: formatDuration,
            name: `Z${i + 1} · ${name}`,
          })),
        },
      ],
    },
  ];
}

// Built once: the cards take no theme argument.
export const CHART_GROUPS = chartGroups();

/**
 * Backend metric names of the given aggregation, over all cards.
 */
export function metricsOf(aggregation: ChartMetric["aggregation"]): string[] {
  return CHART_GROUPS.flatMap((group) => group.charts.flatMap((chart: ChartSpec) => chart.metrics))
    .filter((metric) => metric.aggregation === aggregation)
    .map((metric) => metric.metric);
}
