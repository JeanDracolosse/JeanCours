import React, { Suspense } from "react";
import { Await, useAsyncError, useLoaderData, useNavigate } from "react-router";
import { Flex, Loader, Stack, Text, Title } from "@mantine/core";
import { CalendarStats, ClipboardList } from "tabler-icons-react";
import Charts from "~/components/chart/charts";
import ChartCard from "~/components/chart/chartCard";
import PlanChart from "~/components/chart/planChart";
import SundayIndicators from "~/components/plan/sundayIndicators";
import type { DataSeriesType } from "~/interfaces";
import { CHART_GROUPS, metricsOf, SEASON_START } from "~/utils/charts";
import { longDate, shortDate } from "~/utils/formatters";
import { readThresholds } from "~/utils/indicators";
import { isoWeekRange, shiftIsoWeek, toIsoWeek, weekChartsPath } from "~/utils/isoWeek";
import { getIndex, getMetricAvgByWeek, getMetricSumByWeek, getTrainingLoadByDay, orFallback } from "~/utils/mongo";
import { daysToRace, PLAN, PLAN_START, planWeekFor, RACE_DATE, todayUtc } from "~/utils/plan";
import { finishedWeeks, planProgress, weeklyProgress, type WeekProgress } from "~/utils/planProgress";
import { EMPTY_DAYS, weeklyLoad } from "~/utils/weekSeries";

// The Sunday indicators also show the weeks just before the plan, so the table is never empty.
const WEEKS_BEFORE_PLAN = 4;
const planStartWeek = toIsoWeek(PLAN_START);
const shiftedStart = shiftIsoWeek(planStartWeek.year, planStartWeek.week, -WEEKS_BEFORE_PLAN);
const INDICATORS_FROM = isoWeekRange(shiftedStart.year, shiftedStart.week).from;

function PlanHeader({ today }: { today: string }) {
  const current = planWeekFor(today);
  const days = daysToRace(today);
  if (days < 0) return null;
  return (
    <Title order={2} fz={{ base: 18, sm: 26 }}>
      Jour J le{" "}
      <Text span c="primaryColor" inherit>
        {longDate(RACE_DATE)}
      </Text>{" "}
      ·{" "}
      <Text span c="primaryColor" inherit>
        J-{days}
      </Text>
      {current ? (
        <>
          {" "}
          · semaine{" "}
          <Text span c="primaryColor" inherit>
            {current.week} / {PLAN.length}
          </Text>
        </>
      ) : (
        <> · le plan commence le {longDate(PLAN_START)}</>
      )}
    </Title>
  );
}

function ErrorElement() {
  const error = useAsyncError();
  return (
    <Stack pl="xl" align="stretch" justify="flex-start">
      <Title pt="xl" order={4}>
        Impossible de charger les données de la saison
      </Title>
      <Text c="dimmed">{error instanceof Error ? error.message : String(error)}</Text>
    </Stack>
  );
}

type SeasonData = { index: string[]; values: DataSeriesType; weeks: WeekProgress[] };

// Weekly sums the indicators need, whatever the chart cards show.
const INDICATOR_SUMS = ["duration", "distance", "elevationGain"];

export async function loader() {
  const thresholds = readThresholds(process.env);
  const today = todayUtc();
  // Up to today: without `to`, the backend stops at the last run's week and drops recent weeks without runs.
  const season = { from: SEASON_START, to: today };
  // One promise for the page. The weekly load is derived from the daily load (as the backend's /trainingLoad does),
  // which also feeds monotony and rest days; a 409 (no heart-rate threshold) leaves only the load parts empty.
  const data: Promise<SeasonData> = Promise.all([
    getIndex(season),
    getMetricSumByWeek([...new Set([...metricsOf("sum"), ...INDICATOR_SUMS])], season),
    getMetricAvgByWeek(metricsOf("avg"), season),
    orFallback(getTrainingLoadByDay(season), EMPTY_DAYS),
  ]).then(([index, sums, averages, daily]) => {
    const load = weeklyLoad(index, daily);
    const weeks = weeklyProgress({ index, sums, load, daily, thresholds });
    const monotony = weeks.map((week) => week.monotony.value);
    return { index, weeks, values: { ...averages, ...sums, ...load, monotony } };
  });
  return { data, today };
}

export default function SeasonCharts() {
  const { data, today } = useLoaderData() as { data: SeasonData; today: string };
  const navigate = useNavigate();

  return (
    <Stack gap="md">
      <Title order={1} fz={{ base: 26, sm: 34 }}>
        Saison
      </Title>
      <PlanHeader today={today} />
      <Suspense
        fallback={
          <Flex justify="center" align="center">
            <Loader size={50} />
          </Flex>
        }
      >
        <Await resolve={data} errorElement={<ErrorElement />}>
          {({ index, values, weeks }) => (
            <Stack gap="xl">
              <ChartCard
                id="plan"
                title="Volume prévu et réalisé"
                icon={(color, size) => <ClipboardList size={size} strokeWidth={1.5} color={color} />}
                description={
                  <Text>
                    Heures de course (ou D+, depuis la légende) prévues par le plan en gris, faites en couleur. Les
                    semaines allégées sont marquées en fond, le plafond hebdo en pointillé. Cliquer sur une semaine
                    ouvre son détail.
                  </Text>
                }
              >
                <PlanChart progress={planProgress(weeks)} />
              </ChartCard>
              <ChartCard
                id="indicators"
                title="Repères"
                icon={(color, size) => <CalendarStats size={size} strokeWidth={1.5} color={color} />}
                description={
                  <Text>
                    Une ligne par semaine terminée, depuis {WEEKS_BEFORE_PLAN} semaines avant le plan. Orange : volume
                    au-delà de +15 % ou en deçà de -25 % du plan, forme en baisse 3 semaines de suite hors semaines
                    allégées, monotonie, km par rapport aux 3 semaines précédentes et jours de repos au-delà des seuils
                    du plan. La fraîcheur n’a une couleur que si son seuil est réglé.
                  </Text>
                }
              >
                <SundayIndicators weeks={finishedWeeks(weeks, INDICATORS_FROM, today)} />
              </ChartCard>
              <Charts
                groups={CHART_GROUPS}
                values={values}
                categories={index}
                axisLabel={shortDate}
                tooltipLabel={(monday) => `Semaine du ${shortDate(monday)}`}
                onClick={(monday) => navigate(weekChartsPath(monday))}
              />
            </Stack>
          )}
        </Await>
      </Suspense>
    </Stack>
  );
}
