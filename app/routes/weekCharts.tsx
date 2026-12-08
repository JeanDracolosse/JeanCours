import React from "react";
import { useLoaderData } from "react-router";
import { Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { WeekAlerts } from "~/components/dashboard/alertCards";
import { AsyncError, Deferred, PageHeader, PageLoader } from "~/components/dashboard/page";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { SessionBlocks } from "~/components/dashboard/sessionBlocks";
import { SectionLabel, StatusPill } from "~/components/dashboard/ui";
import { type Alert, type AlertLevel, alertsByWeek, readThresholds, weekStatus, type WeekStatus } from "~/utils/alerts";
import { formatHoursMinutes, formatMeters as meters, monthDate } from "~/utils/formatters";
import { addDays, isoWeekRange, weekChartsPath } from "~/utils/isoWeek";
import { getWeekFacts } from "~/utils/mongo";
import { planLine, planWeekFor, todayUtc } from "~/utils/plan";
import { weekBlocks } from "~/utils/sessions";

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
};

export async function loader({ params }: { params: { year: string; week: string } }) {
  const year = parseInt(params.year);
  const week = parseInt(params.week);
  const range = isoWeekRange(year, week);
  const today = todayUtc();
  const thresholds = readThresholds(process.env);
  const span = { from: addDays(range.from, -7 * HISTORY_WEEKS), to: range.to };
  const runMondays = Array.from({ length: RUNS_WEEKS + 1 }, (_, i) => addDays(range.from, -7 * (RUNS_WEEKS - i)));

  // One promise for the page.
  const data: Promise<WeekData> = getWeekFacts(span, runMondays, today).then((facts) => {
    const i = facts.findIndex((entry) => entry.monday === range.from);
    if (i === -1) throw new Error("Semaine absente des données");
    const byWeek = alertsByWeek(facts.slice(0, i + 1), thresholds);
    const alerts = byWeek[i].alerts;
    const strip = Array.from({ length: STRIP_WEEKS }, (_, k) => byWeek[i - STRIP_WEEKS + 1 + k]?.alerts);
    const history = Object.fromEntries(
      alerts.map((alert, a) => [alert.id, strip.map((weekly) => weekly?.[a].level ?? "ok")])
    );
    return { alerts, history, status: weekStatus(alerts), hours: facts[i].hours, elevation: facts[i].elevation };
  });

  return { data, plan: planWeekFor(range.from) ?? null, thresholds, today, monday: range.from };
}

export const meta = ({ params }: { params: { year: string; week: string } }) => [
  { title: `Semaine du ${monthDate(isoWeekRange(parseInt(params.year), parseInt(params.week)).from)} · Jean Cours` },
];

export default function WeekCharts() {
  const { data, plan, thresholds, today, monday } = useLoaderData<typeof loader>();
  // A week still to come has no data: no status, no alerts.
  const started = monday <= today;
  // Days to the race from today in the current week, from the Monday in any other.
  const subtitle = plan ? planLine(plan.year, started && today <= addDays(monday, 6) ? today : monday) : null;

  return (
    <Stack gap={20}>
      <PageHeader
        prefix="Semaine du"
        accent={monthDate(monday)}
        previous={{ label: "Semaine précédente", to: weekChartsPath(addDays(monday, -7)) }}
        next={{ label: "Semaine suivante", to: weekChartsPath(addDays(monday, 7)) }}
      >
        <Group gap={12} justify="center">
          {subtitle && (
            <Text fz={14} c="dimmed">
              {subtitle}
            </Text>
          )}
          {started && <Deferred resolve={data}>{({ status }) => <StatusPill status={status} />}</Deferred>}
        </Group>
      </PageHeader>
      {/* The plan's sessions need no backend data: only the totals and alerts wait for it. */}
      {plan && (
        <>
          <SectionLabel>Séances</SectionLabel>
          <SessionBlocks blocks={weekBlocks(plan)} />
          <Deferred resolve={data}>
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
          </Deferred>
        </>
      )}
      {started && (
        <>
          <SectionLabel>Alertes</SectionLabel>
          <Deferred
            resolve={data}
            fallback={PageLoader}
            error={<AsyncError title="Impossible de charger les alertes de la semaine" />}
          >
            {({ alerts, history }) => <WeekAlerts alerts={alerts} history={history} thresholds={thresholds} />}
          </Deferred>
        </>
      )}
    </Stack>
  );
}
