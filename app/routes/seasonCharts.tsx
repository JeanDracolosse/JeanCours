import React, { Suspense } from "react";
import { Await, Link, useAsyncError, useLoaderData, useNavigate } from "react-router";
import { ActionIcon, Flex, Group, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "tabler-icons-react";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { type AlertWeek, SeasonAlertCards, UpcomingCards } from "~/components/dashboard/seasonCards";
import { type Phase, type SeasonColumn, SeasonWeeks } from "~/components/dashboard/seasonWeeks";
import { SectionLabel } from "~/components/dashboard/ui";
import {
  type Alert,
  buildWeekFacts,
  lightWeeks,
  readThresholds,
  weekAlerts,
  type WeekRuns,
  weekStatus,
  type WeekStatus,
} from "~/utils/alerts";
import { formatHoursMinutes, formatMeters as meters, shortDate } from "~/utils/formatters";
import { addDays, toIsoWeek, weekChartsPath } from "~/utils/isoWeek";
import {
  getIndex,
  getMetricByActivity,
  getMetricSumByWeek,
  getTrainingLoadByDay,
  mapWithLimit,
  orFallback,
  RUN_CALLS_AT_ONCE,
} from "~/utils/mongo";
import { daysToRace, PLAN, planWeekFor, SEASON, todayUtc } from "~/utils/plan";
import { currentSeasonYear, PLAN_YEAR, seasonFor } from "~/utils/season";
import { bigSessions } from "~/utils/sessions";
import { EMPTY_DAYS } from "~/utils/weekSeries";

// Weeks of history before the season, for the first weeks' alerts (4-week references, light-week count).
const HISTORY_WEEKS = 12;
// Weeks before the season that need each run, for the first weeks' longest-run reference.
const RUNS_WEEKS_BEFORE = 4;

type SeasonWeek = {
  monday: string;
  hours: number;
  elevation: number;
  status: WeekStatus;
  // Only the orange and red ones.
  alerts: Alert[];
  light: boolean;
};

type SeasonData = { weeks: SeasonWeek[] };

const mondaysBetween = (from: string, to: string) => {
  const mondays: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 7)) mondays.push(day);
  return mondays;
};

export async function loader({ params }: { params: { year?: string } }) {
  const today = todayUtc();
  const asked = Number(params.year);
  if (params.year !== undefined && !(Number.isInteger(asked) && asked >= 2000 && asked <= 2100))
    throw new Response("Saison introuvable", { status: 404 });
  const year = params.year === undefined ? currentSeasonYear(today) : asked;
  const season = seasonFor(year);
  const thresholds = readThresholds(process.env);
  const to = season.to < today ? season.to : today;
  const historyFrom = addDays(season.from, -7 * HISTORY_WEEKS);
  const runMondays = season.from > today ? [] : mondaysBetween(addDays(season.from, -7 * RUNS_WEEKS_BEFORE), to);
  const span = { from: historyFrom, to };

  // One promise for the page; a season still to come has no data yet.
  const data: Promise<SeasonData> =
    season.from > today
      ? Promise.resolve({ weeks: [] })
      : Promise.all([
          getIndex(span),
          getMetricSumByWeek(["duration", "elevationGain"], span),
          orFallback(getTrainingLoadByDay(span), EMPTY_DAYS),
          mapWithLimit(runMondays, RUN_CALLS_AT_ONCE, (monday) => {
            const { year: isoYear, week } = toIsoWeek(monday);
            return orFallback(getMetricByActivity(isoYear, week, ["duration"]), null);
          }),
        ]).then(([index, sums, daily, runLists]) => {
          const runs: Record<string, WeekRuns> = {};
          runMondays.forEach((monday, i) => {
            const list = runLists[i];
            if (list) runs[monday] = { duration: list.duration ?? [], startTimeLocal: list.startTimeLocal };
          });
          const facts = buildWeekFacts(index, sums, daily, runs, today);
          const light = lightWeeks(facts, thresholds);
          let weeks = facts.flatMap((week, i): SeasonWeek[] => {
            if (week.monday < season.from || week.monday > season.to) return [];
            const alerts = weekAlerts(facts, i, thresholds);
            return [
              {
                monday: week.monday,
                hours: week.hours,
                elevation: week.elevation,
                status: weekStatus(alerts),
                alerts: alerts.filter((alert) => alert.level !== "ok"),
                light: light[i],
              },
            ];
          });
          // Without a plan, the season is the weeks between the first and the last run.
          if (!season.plan) {
            const ran = weeks.flatMap((week, i) => (week.hours > 0 ? [i] : []));
            weeks = ran.length ? weeks.slice(ran[0], ran[ran.length - 1] + 1) : [];
          }
          return { weeks };
        });

  return { data, year, plan: season.plan, today, lastYear: Math.max(PLAN_YEAR, currentSeasonYear(today)) };
}

export const meta = ({ data }: { data?: { year: number } }) => [{ title: `Saison ${data?.year ?? ""} · Jean Cours` }];

function ErrorElement() {
  const error = useAsyncError();
  return (
    <Stack>
      <Title order={4}>Impossible de charger les données de la saison</Title>
      <Text c="dimmed">{error instanceof Error ? error.message : String(error)}</Text>
    </Stack>
  );
}

const LEVEL = { ok: "ok", vigilance: "orange", stop: "red" } as const;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Consecutive plan weeks of the same phase; « Base (Daniels I/II) » is shown as « Base ».
const PHASES: Phase[] = SEASON.weeks.reduce<Phase[]>((phases, week) => {
  const name = week.phase_label.replace(/\s*\(.*\)$/, "");
  const last = phases[phases.length - 1];
  if (last?.name === name) last.weeks++;
  else phases.push({ name, weeks: 1 });
  return phases;
}, []);

function PlanSeason({ weeks, today, open }: { weeks: SeasonWeek[]; today: string; open: (monday: string) => void }) {
  const byMonday = new Map(weeks.map((week) => [week.monday, week]));
  const current = planWeekFor(today);
  const columns: SeasonColumn[] = PLAN.map((plan) => {
    const week = byMonday.get(plan.start);
    return {
      monday: plan.start,
      label: `S${plan.week}`,
      planned: plan.run_hours,
      done: week?.hours ?? 0,
      level: week && plan.start <= today ? LEVEL[week.status] : null,
      current: plan.week === current?.week,
    };
  });
  const plannedHours = sum(PLAN.map((plan) => plan.run_hours));
  const plannedElevation = sum(PLAN.map((plan) => plan.elevation_gain_m));
  const passed = PLAN.filter((plan) => plan.end < today);
  const doneHours = sum(weeks.map((week) => week.hours));
  const doneElevation = sum(weeks.map((week) => week.elevation));
  const upcoming = today > PLAN[PLAN.length - 1].end ? [] : bigSessions(current?.week ?? 0);
  const alertWeeks: AlertWeek[] = weeks
    .filter((week) => week.status !== "ok" && week.monday <= today)
    .reverse()
    .map((week) => ({
      label: `S${planWeekFor(week.monday)?.week} · ${shortDate(week.monday)}`,
      monday: week.monday,
      status: week.status,
      alerts: week.alerts,
    }));

  return (
    <Stack gap={20}>
      <SectionLabel>Total</SectionLabel>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={16}>
        <ProgressCard
          label="Course"
          done={formatHoursMinutes(doneHours)}
          target={`/ ${formatHoursMinutes(plannedHours)}`}
          ratio={doneHours / plannedHours}
          planned={sum(passed.map((plan) => plan.run_hours)) / plannedHours}
          big
        />
        <ProgressCard
          label="D+"
          done={meters(doneElevation)}
          target={`/ ${meters(plannedElevation)}`}
          ratio={doneElevation / plannedElevation}
          planned={sum(passed.map((plan) => plan.elevation_gain_m)) / plannedElevation}
          big
        />
      </SimpleGrid>
      <SectionLabel>Semaines</SectionLabel>
      <SeasonWeeks columns={columns} phases={PHASES} onOpen={open} />
      {upcoming.length > 0 && (
        <>
          <SectionLabel>À venir</SectionLabel>
          <UpcomingCards
            sessions={upcoming.map((session) => ({
              label: `S${session.week} · ${shortDate(session.start)}`,
              monday: session.start,
              item: session.item,
            }))}
            onOpen={open}
          />
        </>
      )}
      {alertWeeks.length > 0 && (
        <>
          <SectionLabel>Alertes</SectionLabel>
          <SeasonAlertCards weeks={alertWeeks} onOpen={open} />
        </>
      )}
    </Stack>
  );
}

function FreeSeason({ weeks, today, open }: { weeks: SeasonWeek[]; today: string; open: (monday: string) => void }) {
  if (weeks.length === 0) return null;
  const thisMonday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const total = sum(weeks.map((week) => week.hours));
  const columns: SeasonColumn[] = weeks.map((week) => ({
    monday: week.monday,
    label: shortDate(week.monday),
    done: week.hours,
    level: LEVEL[week.status],
    current: week.monday === thisMonday,
    tag: week.light ? "légère" : undefined,
  }));
  const alertWeeks: AlertWeek[] = weeks
    .filter((week) => week.status !== "ok")
    .reverse()
    .map((week) => ({ label: shortDate(week.monday), monday: week.monday, status: week.status, alerts: week.alerts }));

  return (
    <Stack gap={20}>
      <SectionLabel>Total</SectionLabel>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={16}>
        <ProgressCard label="Course" done={formatHoursMinutes(total)} big />
        <ProgressCard label="Moyenne" done={formatHoursMinutes(total / weeks.length)} target="/ sem." big />
      </SimpleGrid>
      <SectionLabel>Semaines</SectionLabel>
      <SeasonWeeks columns={columns} onOpen={open} />
      {alertWeeks.length > 0 && (
        <>
          <SectionLabel>Alertes</SectionLabel>
          <SeasonAlertCards weeks={alertWeeks} onOpen={open} />
        </>
      )}
    </Stack>
  );
}

function subtitle(plan: boolean, weeks: SeasonWeek[], today: string): string | null {
  if (plan) {
    const current = planWeekFor(today);
    const days = daysToRace(today);
    return (
      [current && `S${current.week} / ${PLAN.length}`, days >= 0 && `J-${days}`].filter(Boolean).join(" · ") || null
    );
  }
  if (weeks.length === 0) return null;
  const count = weeks.length;
  return `${shortDate(weeks[0].monday)} → ${shortDate(weeks[count - 1].monday)} · ${count} semaine${count > 1 ? "s" : ""}`;
}

export default function SeasonCharts() {
  const { data, year, plan, today, lastYear } = useLoaderData() as {
    data: Promise<SeasonData>;
    year: number;
    plan: boolean;
    today: string;
    lastYear: number;
  };
  const navigate = useNavigate();
  const open = (monday: string) => navigate(weekChartsPath(monday));
  const planSubtitle = plan ? subtitle(true, [], today) : null;

  return (
    <Stack gap={20}>
      <Group gap={16} wrap="nowrap">
        <ActionIcon
          component={Link}
          to={`/charts/${year - 1}`}
          variant="light"
          size={44}
          radius={8}
          aria-label="Saison précédente"
        >
          <ArrowLeft size={22} />
        </ActionIcon>
        <Stack gap={6} align="center" style={{ flex: 1, minWidth: 0 }}>
          <Title order={1} fz={{ base: 24, sm: 32 }} ta="center">
            Saison{" "}
            <Text span c="var(--jc-accent)" inherit>
              {year}
            </Text>
          </Title>
          {plan ? (
            planSubtitle && (
              <Text fz={14} c="dimmed">
                {planSubtitle}
              </Text>
            )
          ) : (
            <Suspense fallback={null}>
              <Await resolve={data} errorElement={null}>
                {({ weeks }) => (
                  <Text fz={14} c="dimmed">
                    {subtitle(false, weeks, today)}
                  </Text>
                )}
              </Await>
            </Suspense>
          )}
        </Stack>
        {year < lastYear ? (
          <ActionIcon
            component={Link}
            to={`/charts/${year + 1}`}
            variant="light"
            size={44}
            radius={8}
            aria-label="Saison suivante"
          >
            <ArrowRight size={22} />
          </ActionIcon>
        ) : (
          <ActionIcon variant="light" size={44} radius={8} aria-label="Saison suivante" disabled>
            <ArrowRight size={22} />
          </ActionIcon>
        )}
      </Group>
      <Suspense
        fallback={
          <Flex justify="center">
            <Loader size={50} />
          </Flex>
        }
      >
        <Await resolve={data} errorElement={<ErrorElement />}>
          {({ weeks }) =>
            plan ? (
              <PlanSeason weeks={weeks} today={today} open={open} />
            ) : (
              <FreeSeason weeks={weeks} today={today} open={open} />
            )
          }
        </Await>
      </Suspense>
    </Stack>
  );
}
