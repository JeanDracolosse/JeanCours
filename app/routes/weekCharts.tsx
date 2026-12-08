import React, { Suspense } from "react";
import { Await, useAsyncError, useLoaderData, useNavigate } from "react-router";
import { ActionIcon, Flex, Group, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "tabler-icons-react";
import { NextWeekWarnings, WeekAlerts } from "~/components/dashboard/alertCards";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { SessionBlocks } from "~/components/dashboard/sessionBlocks";
import { SectionLabel, StatusPill } from "~/components/dashboard/ui";
import type { PlanWeek } from "~/interfaces";
import {
  type Alert,
  type AlertLevel,
  announcementReference,
  type AlertThresholds,
  buildWeekFacts,
  nextWeekAnnouncement,
  readThresholds,
  weekAlerts,
  type WeekRuns,
  weekStatus,
  type WeekStatus,
} from "~/utils/alerts";
import { formatHoursMinutes, formatMeters as meters, monthDate } from "~/utils/formatters";
import { addDays, isoWeekRange, shiftIsoWeek } from "~/utils/isoWeek";
import {
  getIndex,
  getMetricByActivity,
  getMetricSumByWeek,
  getTrainingLoadByDay,
  mapWithLimit,
  orFallback,
  RUN_CALLS_AT_ONCE,
} from "~/utils/mongo";
import { daysToRace, isExceptionalWeek, PLAN, planWeekFor, todayUtc } from "~/utils/plan";
import { longRunHours, weekBlocks } from "~/utils/sessions";
import { EMPTY_DAYS } from "~/utils/weekSeries";

// Weeks of history before the shown one: the 6-week strips, their 4-week references and the light-week count.
const HISTORY_WEEKS = 17;
// Weeks before the shown one that need each run (longest run, rest days): the strips and their 4-week references.
const RUNS_WEEKS = 9;
const STRIP_WEEKS = 6;

type WeekData = {
  alerts: Alert[];
  // Levels of each alert over the last 6 weeks, this one last.
  history: Record<string, AlertLevel[]>;
  status: WeekStatus;
  hours: number;
  elevation: number;
  // Next week's planned peaks above a threshold.
  announcement: Alert[];
};

export async function loader({ params }: { params: { year: string; week: string } }) {
  const year = parseInt(params.year);
  const week = parseInt(params.week);
  const range = isoWeekRange(year, week);
  const today = todayUtc();
  const thresholds = readThresholds(process.env);
  const first = shiftIsoWeek(year, week, -HISTORY_WEEKS);
  const span = { from: isoWeekRange(first.year, first.week).from, to: range.to };
  const next = shiftIsoWeek(year, week, 1);
  const nextPlan = planWeekFor(isoWeekRange(next.year, next.week).from) ?? null;

  const runWeeks = Array.from({ length: RUNS_WEEKS + 1 }, (_, i) => shiftIsoWeek(year, week, i - RUNS_WEEKS));
  // One promise for the page. A week whose runs fail to load only loses its longest run and rest days.
  const data: Promise<WeekData> = Promise.all([
    getIndex(span),
    getMetricSumByWeek(["duration", "elevationGain"], span),
    orFallback(getTrainingLoadByDay(span), EMPTY_DAYS),
    mapWithLimit(runWeeks, RUN_CALLS_AT_ONCE, (target) =>
      orFallback(getMetricByActivity(target.year, target.week, ["duration"]), null)
    ),
  ]).then(([index, sums, daily, runLists]) => {
    const runs: Record<string, WeekRuns> = {};
    runWeeks.forEach((target, i) => {
      const list = runLists[i];
      if (list)
        runs[isoWeekRange(target.year, target.week).from] = {
          duration: list.duration ?? [],
          startTimeLocal: list.startTimeLocal,
        };
    });
    const facts = buildWeekFacts(index, sums, daily, runs, today);
    const i = facts.findIndex((entry) => entry.monday === range.from);
    if (i === -1) throw new Error("Semaine absente des données");
    const alerts = weekAlerts(facts, i, thresholds);
    const strip = Array.from({ length: STRIP_WEEKS }, (_, k) => i - STRIP_WEEKS + 1 + k).map((k) =>
      k >= 0 ? weekAlerts(facts, k, thresholds) : null
    );
    const history = Object.fromEntries(
      alerts.map((alert, a) => [alert.id, strip.map((weekly) => weekly?.[a].level ?? "ok")])
    );
    const longest = nextPlan ? longRunHours(nextPlan.long_description) : [];
    const announcement = nextPlan
      ? nextWeekAnnouncement(
          {
            hours: nextPlan.run_hours,
            elevation: nextPlan.elevation_gain_m,
            longest: longest.length ? Math.max(...longest) : null,
            exceptional: isExceptionalWeek(nextPlan),
          },
          announcementReference(facts, i),
          thresholds
        )
      : [];
    return {
      alerts,
      history,
      status: weekStatus(alerts),
      hours: facts[i].hours,
      elevation: facts[i].elevation,
      announcement,
    };
  });

  return { data, plan: planWeekFor(range.from) ?? null, nextPlan, thresholds, today, monday: range.from, year, week };
}

export const meta = ({ params }: { params: { year: string; week: string } }) => [
  { title: `Semaine du ${monthDate(isoWeekRange(parseInt(params.year), parseInt(params.week)).from)} · Jean Cours` },
];

function ErrorElement() {
  const error = useAsyncError();
  return (
    <Stack>
      <Title order={4}>Impossible de charger les alertes de la semaine</Title>
      <Text c="dimmed">{error instanceof Error ? error.message : String(error)}</Text>
    </Stack>
  );
}

export default function WeekCharts() {
  const { data, plan, nextPlan, thresholds, today, monday, year, week } = useLoaderData() as {
    data: Promise<WeekData>;
    plan: PlanWeek | null;
    nextPlan: PlanWeek | null;
    thresholds: AlertThresholds;
    today: string;
    monday: string;
    year: number;
    week: number;
  };
  const navigate = useNavigate();
  const goToWeek = (delta: number) => {
    const target = shiftIsoWeek(year, week, delta);
    navigate(`/weekCharts/${target.year}/${target.week}`);
  };
  // A week still to come has no data: no status, no alerts.
  const started = monday <= today;
  // Days to the race from today in the current week, from the Monday in any other.
  const days = daysToRace(started && today <= addDays(monday, 6) ? today : monday);
  const subtitle = plan
    ? [`S${plan.week} / ${PLAN.length}`, days >= 0 && `J-${days}`].filter(Boolean).join(" · ")
    : null;
  const title = monthDate(monday);

  return (
    <Stack gap={20}>
      <Group gap={16} wrap="nowrap">
        <ActionIcon variant="light" size={44} radius={8} aria-label="Semaine précédente" onClick={() => goToWeek(-1)}>
          <ArrowLeft size={22} />
        </ActionIcon>
        <Stack gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
          <Title order={1} fz={{ base: 24, sm: 32 }} ta="center">
            Semaine du{" "}
            <Text span c="var(--jc-accent)" inherit>
              {title}
            </Text>
          </Title>
          <Group gap={12} justify="center">
            {subtitle && (
              <Text fz={14} c="dimmed">
                {subtitle}
              </Text>
            )}
            {started && (
              <Suspense fallback={null}>
                <Await resolve={data} errorElement={null}>
                  {({ status }) => <StatusPill status={status} />}
                </Await>
              </Suspense>
            )}
          </Group>
        </Stack>
        <ActionIcon variant="light" size={44} radius={8} aria-label="Semaine suivante" onClick={() => goToWeek(1)}>
          <ArrowRight size={22} />
        </ActionIcon>
      </Group>
      {/* The plan's sessions need no backend data: only the totals, warnings and alerts wait for it. */}
      {plan && (
        <>
          <SectionLabel>Séances</SectionLabel>
          <SessionBlocks blocks={weekBlocks(plan)} />
          <Suspense fallback={null}>
            <Await resolve={data} errorElement={null}>
              {({ hours, elevation }) => (
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={16}>
                  <ProgressCard
                    label="Course"
                    done={formatHoursMinutes(hours)}
                    target={`/ ${formatHoursMinutes(plan.run_hours)}`}
                    ratio={plan.run_hours > 0 ? hours / plan.run_hours : 1}
                  />
                  <ProgressCard
                    label="D+"
                    done={meters(elevation)}
                    target={`/ ${meters(plan.elevation_gain_m)}`}
                    ratio={plan.elevation_gain_m > 0 ? elevation / plan.elevation_gain_m : 1}
                  />
                </SimpleGrid>
              )}
            </Await>
          </Suspense>
        </>
      )}
      {nextPlan && (
        <>
          <SectionLabel>Semaine prochaine</SectionLabel>
          <Suspense fallback={null}>
            <Await resolve={data} errorElement={null}>
              {({ announcement }) => <NextWeekWarnings alerts={announcement} thresholds={thresholds} />}
            </Await>
          </Suspense>
          <SessionBlocks blocks={weekBlocks(nextPlan)} quiet />
        </>
      )}
      {started && (
        <>
          <SectionLabel>Alertes</SectionLabel>
          <Suspense
            fallback={
              <Flex justify="center">
                <Loader size={50} />
              </Flex>
            }
          >
            <Await resolve={data} errorElement={<ErrorElement />}>
              {({ alerts, history }) => <WeekAlerts alerts={alerts} history={history} thresholds={thresholds} />}
            </Await>
          </Suspense>
        </>
      )}
    </Stack>
  );
}
