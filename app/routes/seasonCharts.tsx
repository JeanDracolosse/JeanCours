import React from "react";
import { useLoaderData, useNavigate } from "react-router";
import { SimpleGrid, Stack, Text } from "@mantine/core";
import { AsyncError, Deferred, PageHeader, PageLoader } from "~/components/dashboard/page";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { type AlertWeek, SeasonAlertCards } from "~/components/dashboard/seasonCards";
import { type Phase, type SeasonColumn, SeasonWeeks } from "~/components/dashboard/seasonWeeks";
import { SectionLabel } from "~/components/dashboard/ui";
import { type Alert, alertsByWeek, readThresholds, weekStatus, type WeekStatus } from "~/utils/alerts";
import { formatHoursMinutes, formatMeters as meters, shortDate } from "~/utils/formatters";
import { addDays, weekChartsPath } from "~/utils/isoWeek";
import { getWeekFacts } from "~/utils/mongo";
import type { SeasonPlan } from "~/interfaces";
import { planFor, planLine, planWeekFor, todayUtc } from "~/utils/plan";
import { currentSeasonYear, lastPlanYear, seasonFor } from "~/utils/season";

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
      : getWeekFacts(span, runMondays, today).then((facts) => {
          const byWeek = alertsByWeek(facts, thresholds);
          let weeks = facts.flatMap((week, i): SeasonWeek[] => {
            if (week.monday < season.from || week.monday > season.to) return [];
            const { alerts, light } = byWeek[i];
            return [
              {
                monday: week.monday,
                hours: week.hours,
                elevation: week.elevation,
                status: weekStatus(alerts),
                alerts: alerts.filter((alert) => alert.level !== "ok"),
                light,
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

  return { data, year, plan: season.plan, today, lastYear: Math.max(lastPlanYear(), currentSeasonYear(today)) };
}

export const meta = ({ data }: { data?: { year: number } }) => [{ title: `Saison ${data?.year ?? ""} · Jean Cours` }];

const LEVEL = { ok: "ok", vigilance: "orange", stop: "red" } as const;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function PlanSeason({
  season,
  weeks,
  today,
  open,
}: {
  season: SeasonPlan;
  weeks: SeasonWeek[];
  today: string;
  open: (monday: string) => void;
}) {
  // The weeks after the race of the year before come first: done bars only, no phase.
  const before = weeks.filter((week) => week.monday < season.start);
  const planWeeks = weeks.filter((week) => week.monday >= season.start);
  // « Base (Daniels I/II) » is shown as « Base »; neighbours with the same name make one phase.
  const phases = season.phases
    .reduce<Phase[]>(
      (merged, phase) => {
        const name = phase.name.replace(/\s*\(.*\)$/, "");
        const last = merged[merged.length - 1];
        if (merged.length > 1 && last.name === name) last.weeks += phase.weeks;
        else merged.push({ name, weeks: phase.weeks });
        return merged;
      },
      [{ name: "", weeks: before.length }]
    )
    .filter((phase) => phase.weeks > 0);
  const byMonday = new Map(weeks.map((week) => [week.monday, week]));
  const columns: SeasonColumn[] = [
    ...before.map((week) => ({
      monday: week.monday,
      label: shortDate(week.monday),
      done: week.hours,
      level: LEVEL[week.status],
      current: week.monday <= today && today <= addDays(week.monday, 6),
    })),
    ...season.weeks.map((plan) => {
      const week = byMonday.get(plan.start);
      return {
        monday: plan.start,
        label: `S${plan.week}`,
        planned: plan.run_hours,
        done: week?.hours ?? 0,
        level: week && plan.start <= today ? LEVEL[week.status] : null,
        current: plan.start <= today && today <= plan.end,
      };
    }),
  ];
  // The totals compare the plan with its own weeks.
  const plannedHours = sum(season.weeks.map((plan) => plan.run_hours));
  const plannedElevation = sum(season.weeks.map((plan) => plan.elevation_gain_m));
  const passed = season.weeks.filter((plan) => plan.end < today);
  const doneHours = sum(planWeeks.map((week) => week.hours));
  const doneElevation = sum(planWeeks.map((week) => week.elevation));
  const alertWeeks: AlertWeek[] = weeks
    .filter((week) => week.status !== "ok" && week.monday <= today)
    .reverse()
    .map((week) => ({
      label: [week.monday >= season.start && `S${planWeekFor(week.monday)?.week}`, shortDate(week.monday)]
        .filter(Boolean)
        .join(" · "),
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
      <SeasonWeeks columns={columns} phases={phases} onOpen={open} />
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

// A season without a plan: from its first to its last week with runs.
function freeSubtitle(weeks: SeasonWeek[]): string | null {
  if (weeks.length === 0) return null;
  const count = weeks.length;
  return `${shortDate(weeks[0].monday)} → ${shortDate(weeks[count - 1].monday)} · ${count} semaine${count > 1 ? "s" : ""}`;
}

const Subtitle = ({ text }: { text: string | null }) =>
  text && (
    <Text fz={14} c="dimmed">
      {text}
    </Text>
  );

export default function SeasonCharts() {
  const { data, year, plan, today, lastYear } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const open = (monday: string) => navigate(weekChartsPath(monday));
  const season = plan ? planFor(year) : undefined;

  return (
    <Stack gap={20}>
      <PageHeader
        prefix="Saison"
        accent={year}
        previous={{ label: "Saison précédente", to: `/charts/${year - 1}` }}
        next={{ label: "Saison suivante", to: year < lastYear ? `/charts/${year + 1}` : null }}
      >
        {plan ? (
          <Subtitle text={planLine(year, today)} />
        ) : (
          <Deferred resolve={data}>{({ weeks }) => <Subtitle text={freeSubtitle(weeks)} />}</Deferred>
        )}
      </PageHeader>
      <Deferred
        resolve={data}
        fallback={PageLoader}
        error={<AsyncError title="Impossible de charger les données de la saison" />}
      >
        {({ weeks }) =>
          season ? (
            <PlanSeason season={season} weeks={weeks} today={today} open={open} />
          ) : (
            <FreeSeason weeks={weeks} today={today} open={open} />
          )
        }
      </Deferred>
    </Stack>
  );
}
