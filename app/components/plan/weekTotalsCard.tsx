import React from "react";
import { SimpleGrid, Text } from "@mantine/core";
import { Sum } from "tabler-icons-react";
import ChartCard from "~/components/chart/chartCard";
import type { MetricValue, PlanWeek } from "~/interfaces";
import { formatHours, formatInteger, formatKm, formatMeters, formatSignedPercent } from "~/utils/formatters";
import { remaining, restDays, versus, volumeVsPlan } from "~/utils/indicators";
import { RULES } from "~/utils/plan";
import { weekDays } from "~/utils/weekSeries";
import SparkTile from "./sparkTile";
import { StatusBadge } from "./statusBadge";

const sum = (values: MetricValue[] = []) => values.reduce<number>((total, value) => total + (value ?? 0), 0);

// The 4 weeks before this one, oldest first: the last one is S-1.
function references(history: MetricValue[]): { previous: number | null; average: number | null } {
  const before = history.slice(0, -1).slice(-4);
  if (before.length === 0) return { previous: null, average: null };
  return {
    previous: before[before.length - 1] ?? 0,
    average: before.reduce<number>((total, value) => total + (value ?? 0), 0) / before.length,
  };
}

function Comparison({ value, history, scale = 1 }: { value: number; history: MetricValue[]; scale?: number }) {
  const { previous, average } = references(history);
  const vsPrevious = versus(value, previous === null ? null : previous / scale);
  const vsAverage = versus(value, average === null ? null : average / scale);
  return (
    <Text c="dimmed" fz="xs" mt={4}>
      vs S-1 : {vsPrevious === null ? "–" : formatSignedPercent(vsPrevious)}
      <br />
      vs moy. 4 sem. : {vsAverage === null ? "–" : formatSignedPercent(vsAverage)}
    </Text>
  );
}

/**
 * The week's totals, each compared with the previous week and the average of the 4 weeks before; plan target and
 * what is left for plan weeks. Values only, no advice.
 * @param props.runs Per-run values of the week (`duration` in s, `elevationGain` and `distance` in m).
 * @param props.history Weekly `distance`, `duration`, `elevationGain` and `tss` of the 4 previous weeks then this one.
 * @param props.today YYYY-MM-DD: colors (volume, rest days) only once the week is over.
 */
export default function WeekTotalsCard({
  monday,
  plan,
  runs,
  startTimes,
  history,
  today,
}: {
  monday: string;
  plan: PlanWeek | null;
  runs: Record<string, MetricValue[]>;
  startTimes: string[];
  history: Record<string, MetricValue[]>;
  today: string;
}) {
  const days = weekDays(monday);
  const weekOver = days[6] <= today;
  const hours = sum(runs.duration) / 3600;
  const elevation = sum(runs.elevationGain);
  const km = sum(runs.distance) / 1000;
  const tss = history.tss?.[history.tss.length - 1] ?? null;
  const volume = plan ? volumeVsPlan(hours, plan.run_hours) : null;
  const rest = restDays(
    startTimes,
    days.filter((day) => day <= today),
    RULES.rest_days_min,
    weekOver
  );

  return (
    <ChartCard
      id="totals"
      title="Totaux de la semaine"
      icon={(color, size) => <Sum size={size} strokeWidth={1.5} color={color} />}
      description={
        <Text>
          Ce qui est fait depuis lundi, comparé à la semaine précédente (S-1) et à la moyenne des 4 semaines d’avant.
          Pour les semaines du plan : prévu et restant ; le temps passe en orange au-delà de +15 % ou en deçà de -25 %
          du plan une fois la semaine finie. Repos : orange si la semaine finie en compte moins de {RULES.rest_days_min}
          .
        </Text>
      }
    >
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="sm" m={{ base: "xs", sm: "md" }}>
        <SparkTile title="Distance" value={formatKm(km)}>
          <Comparison value={km} history={history.distance ?? []} scale={1000} />
        </SparkTile>
        <SparkTile
          title="Temps de course"
          value={plan ? `${formatHours(hours)} / ${formatHours(plan.run_hours)}` : formatHours(hours)}
          caption={plan ? `reste ${formatHours(remaining(plan.run_hours, hours))}` : undefined}
          badge={
            weekOver &&
            volume?.value !== null &&
            volume?.value !== undefined && (
              <StatusBadge status={volume.status}>{formatSignedPercent(volume.value)}</StatusBadge>
            )
          }
        >
          <Comparison value={hours} history={history.duration ?? []} scale={3600} />
        </SparkTile>
        <SparkTile
          title="Dénivelé positif"
          value={plan ? `${Math.round(elevation)} / ${formatMeters(plan.elevation_gain_m)}` : formatMeters(elevation)}
          caption={plan ? `reste ${formatMeters(remaining(plan.elevation_gain_m, elevation))}` : undefined}
        >
          <Comparison value={elevation} history={history.elevationGain ?? []} />
        </SparkTile>
        <SparkTile
          title="Charge (TSS)"
          value={tss === null ? "–" : formatInteger(tss)}
          caption={tss === null ? "pas de charge calculée" : undefined}
        >
          {tss !== null && <Comparison value={tss} history={history.tss ?? []} />}
        </SparkTile>
        <SparkTile
          title="Sorties"
          value={String(startTimes.length)}
          caption={rest.value === null ? undefined : `${rest.value} j de repos (min ${RULES.rest_days_min})`}
          badge={
            rest.status && <StatusBadge status={rest.status}>{rest.status === "orange" ? "repos" : "ok"}</StatusBadge>
          }
        />
      </SimpleGrid>
    </ChartCard>
  );
}
