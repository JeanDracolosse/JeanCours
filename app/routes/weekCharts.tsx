import React, { Suspense } from "react";
import { Await, NavLink, useLoaderData, useNavigate } from "react-router";
import { ActionIcon, Button, Flex, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "tabler-icons-react";
import FeelCard from "~/components/plan/feelCard";
import WeekDaysCard from "~/components/plan/weekDaysCard";
import WeekTotalsCard from "~/components/plan/weekTotalsCard";
import type {
  ActivityMetricsType,
  DataSeriesType,
  IndicatorThresholds,
  PlanWeek,
  TrainingLoadDaysType,
} from "~/interfaces";
import { monthDate } from "~/utils/formatters";
import { readThresholds } from "~/utils/indicators";
import { isoWeekRange, shiftIsoWeek } from "~/utils/isoWeek";
import { getMetricByActivity, getMetricSumByWeek, getTrainingLoadByDay, orFallback } from "~/utils/mongo";
import { daysToRace, PLAN, planWeekFor, todayUtc } from "~/utils/plan";
import { daysBetween, EMPTY_DAYS, weeklyLoad } from "~/utils/weekSeries";

// One value per run, for the totals and the list of runs.
const RUN_METRICS = ["duration", "distance", "elevationGain", "activityName"];

type WeekData = {
  runs: ActivityMetricsType;
  // This week's daily load (empty without a heart-rate threshold).
  dailyLoad: TrainingLoadDaysType;
  // Weekly distance, duration, elevationGain and tss of the 4 previous weeks then this one.
  history: DataSeriesType;
};

export async function loader({ params }: { params: { year: string; week: string } }) {
  const year = parseInt(params.year);
  const week = parseInt(params.week);
  const range = isoWeekRange(year, week);
  const today = todayUtc();
  const fourWeeksBefore = shiftIsoWeek(year, week, -4);
  const mondays = [-4, -3, -2, -1, 0].map((delta) => {
    const target = shiftIsoWeek(year, week, delta);
    return isoWeekRange(target.year, target.week).from;
  });
  // The 4 previous weeks and this one, for the comparisons.
  const fiveWeeks = { from: isoWeekRange(fourWeeksBefore.year, fourWeeksBefore.week).from, to: range.to };

  // One promise for the page; one daily-load call gives both this week's days and the weekly TSS of the 5 weeks.
  const data: Promise<WeekData> = Promise.all([
    getMetricByActivity(year, week, RUN_METRICS),
    orFallback(getMetricSumByWeek(["distance", "duration", "elevationGain"], fiveWeeks), {} as DataSeriesType),
    orFallback(getTrainingLoadByDay(fiveWeeks), EMPTY_DAYS),
  ]).then(([runs, sums, allDays]) => {
    // Days after today are dropped: for a future range the backend returns decayed values with no load.
    const daily = daysBetween(allDays, fiveWeeks.from, today);
    return {
      runs,
      dailyLoad: daysBetween(daily, range.from, range.to),
      history: { ...sums, ...(daily.date.length ? { tss: weeklyLoad(mondays, daily).tss } : {}) },
    };
  });

  return {
    data,
    plan: planWeekFor(range.from) ?? null,
    thresholds: readThresholds(process.env),
    today,
    monday: range.from,
    sunday: range.to,
    year,
    week,
  };
}

function ErrorElement() {
  return (
    <Stack pl="xl" align="stretch" justify="flex-start">
      <Title pt="xl" order={4}>
        Pas de données sur cette semaine
      </Title>
      <Text c="dimmed">Laissez moi le temps de courir !</Text>
    </Stack>
  );
}

export default function WeekCharts() {
  const { data, plan, thresholds, today, monday, sunday, year, week } = useLoaderData() as {
    data: WeekData;
    plan: PlanWeek | null;
    thresholds: IndicatorThresholds;
    today: string;
    monday: string;
    sunday: string;
    year: number;
    week: number;
  };
  const navigate = useNavigate();
  const goToWeek = (delta: number) => {
    const target = shiftIsoWeek(year, week, delta);
    navigate(`/weekCharts/${target.year}/${target.week}`);
  };
  const days = daysToRace(today);
  const subtitle = plan
    ? [`Semaine ${plan.week} / ${PLAN.length}`, plan.week_type_label, days >= 0 && `J-${days}`]
        .filter(Boolean)
        .join(" · ")
    : "Hors plan";

  return (
    <Stack gap="md">
      <Group gap="xs" wrap="nowrap" justify="space-between">
        <ActionIcon variant="light" size="lg" aria-label="Semaine précédente" onClick={() => goToWeek(-1)}>
          <ArrowLeft />
        </ActionIcon>
        <Stack gap={0} align="center" style={{ flex: 1, minWidth: 0 }}>
          <Title order={1} fz={{ base: 22, sm: 34 }} ta="center">
            Semaine du{" "}
            <Text span c="primaryColor" inherit>
              {monthDate(monday)}
            </Text>
          </Title>
          <Text c="dimmed" fz="sm" ta="center">
            {subtitle}
          </Text>
          {(today < monday || today > sunday) && (
            <Button component={NavLink} to="/weekCharts" variant="subtle" size="compact-sm">
              Revenir à cette semaine
            </Button>
          )}
        </Stack>
        <ActionIcon variant="light" size="lg" aria-label="Semaine suivante" onClick={() => goToWeek(1)}>
          <ArrowRight />
        </ActionIcon>
      </Group>
      <Suspense
        fallback={
          <Flex justify="center" align="center">
            <Loader size={50} />
          </Flex>
        }
      >
        <Await resolve={data} errorElement={<ErrorElement />}>
          {({ runs: { startTimeLocal, activityName, ...runMetrics }, dailyLoad, history }) => (
            <Stack gap="xl">
              <WeekTotalsCard
                monday={monday}
                plan={plan}
                runs={runMetrics}
                startTimes={startTimeLocal}
                history={history}
                today={today}
              />
              <WeekDaysCard plan={plan} runs={runMetrics} names={activityName ?? []} startTimes={startTimeLocal} />
              <FeelCard monday={monday} plan={plan} dailyLoad={dailyLoad} thresholds={thresholds} />
            </Stack>
          )}
        </Await>
      </Suspense>
    </Stack>
  );
}
