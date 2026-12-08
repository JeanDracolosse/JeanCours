import React from "react";
import { SimpleGrid, Text } from "@mantine/core";
import { Activity } from "tabler-icons-react";
import ChartCard from "~/components/chart/chartCard";
import Sparkline from "~/components/chart/sparkline";
import type { IndicatorThresholds, PlanWeek, TrainingLoadDaysType } from "~/interfaces";
import { dayDate, formatInteger, formatNumber, formatSigned } from "~/utils/formatters";
import { monotony, tsbLevel } from "~/utils/indicators";
import { isExceptionalWeek, RULES } from "~/utils/plan";
import { DAY_INITIALS, onDays, weekDays } from "~/utils/weekSeries";
import SparkTile from "./sparkTile";
import { StatusBadge } from "./statusBadge";

// Last known value and its change since the first day of the week.
function lastAndChange(values: number[]): { last: number | null; change: number | null } {
  if (values.length === 0) return { last: null, change: null };
  const last = values[values.length - 1];
  return { last, change: values.length > 1 ? last - values[0] : null };
}

/**
 * Fitness, fatigue, freshness and daily load of the week, each with its day-by-day chart. Values only.
 * @param props.monday The week's Monday, YYYY-MM-DD.
 * @param props.plan The plan week (exceptional weeks are never orange on freshness), or null.
 * @param props.dailyLoad Daily load of the week; empty without a heart-rate threshold.
 */
export default function FeelCard({
  monday,
  plan,
  dailyLoad,
  thresholds,
}: {
  monday: string;
  plan: PlanWeek | null;
  dailyLoad: TrainingLoadDaysType;
  thresholds: IndicatorThresholds;
}) {
  const days = weekDays(monday);
  const dayLabels = days.map(dayDate);
  const ctl = lastAndChange(dailyLoad.ctl);
  const atl = lastAndChange(dailyLoad.atl);
  const tsbValues = lastAndChange(dailyLoad.tsb);
  const tsb = tsbLevel(tsbValues.last, plan !== null && isExceptionalWeek(plan), thresholds);
  const weekMonotony = monotony(dailyLoad.tss, RULES.monotony_alert);
  const sinceMonday = (change: number | null) => (change === null ? "" : `${formatSigned(change)} depuis lundi`);

  if (dailyLoad.date.length === 0) {
    return null;
  }

  const line = (values: number[]) => (
    <Sparkline
      type="line"
      categories={DAY_INITIALS}
      tooltipLabels={dayLabels}
      data={onDays(days, dailyLoad.date, values)}
      format={formatNumber}
    />
  );

  return (
    <ChartCard
      id="form"
      title="État de forme"
      icon={(color, size) => <Activity size={size} strokeWidth={1.5} color={color} />}
      description={
        <Text>
          Forme (CTL), fatigue (ATL) et fraîcheur (TSB) jour par jour, valeur du dernier jour connu. Monotonie : charge
          moyenne des 7 jours divisée par son écart type, orange au-dessus de {RULES.monotony_alert}.
        </Text>
      }
    >
      <SimpleGrid cols={{ base: 2, lg: 4 }} spacing="sm" m={{ base: "xs", sm: "md" }}>
        <SparkTile
          title="Forme (CTL)"
          value={ctl.last === null ? "–" : formatNumber(ctl.last)}
          caption={sinceMonday(ctl.change)}
        >
          {line(dailyLoad.ctl)}
        </SparkTile>
        <SparkTile
          title="Fatigue (ATL)"
          value={atl.last === null ? "–" : formatNumber(atl.last)}
          caption={sinceMonday(atl.change)}
        >
          {line(dailyLoad.atl)}
        </SparkTile>
        <SparkTile
          title="Fraîcheur (TSB)"
          value={tsbValues.last === null ? "–" : formatNumber(tsbValues.last)}
          caption={sinceMonday(tsbValues.change)}
          badge={
            tsb.status && (
              <StatusBadge status={tsb.status}>{tsb.status === "orange" ? "sous le seuil" : "ok"}</StatusBadge>
            )
          }
        >
          {line(dailyLoad.tsb)}
        </SparkTile>
        <SparkTile
          title="Charge par jour · monotonie"
          value={weekMonotony.value === null ? "–" : formatNumber(weekMonotony.value)}
          caption={weekMonotony.value === null ? "monotonie sur les 7 jours" : `seuil ${RULES.monotony_alert}`}
          badge={
            weekMonotony.status && (
              <StatusBadge status={weekMonotony.status}>
                {weekMonotony.status === "orange" ? `au-dessus de ${RULES.monotony_alert}` : "ok"}
              </StatusBadge>
            )
          }
        >
          <Sparkline
            type="column"
            categories={DAY_INITIALS}
            tooltipLabels={dayLabels}
            data={onDays(days, dailyLoad.date, dailyLoad.tss)}
            format={(value) => `${formatInteger(value)} TSS`}
          />
        </SparkTile>
      </SimpleGrid>
    </ChartCard>
  );
}
