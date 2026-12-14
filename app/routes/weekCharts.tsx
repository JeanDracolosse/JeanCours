import React, { useState } from "react";
import { useLoaderData } from "react-router";
import { NumberFormatter, SimpleGrid, Stack, Text } from "@mantine/core";
import { ActiveAlerts } from "~/components/dashboard/activeAlerts";
import { MetricSections } from "~/components/dashboard/metricCard";
import { AsyncError, Deferred, PageHeader, PageLoader } from "~/components/dashboard/page";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { SessionBlocks } from "~/components/dashboard/sessionBlocks";
import { Card, SectionLabel } from "~/components/dashboard/ui";
import type { PlanWeek, WeekDashboard } from "~/interfaces";
import { type Amount, remaining, withShockWeeks } from "~/utils/dashboard";
import { formatHoursMinutes } from "~/utils/hours";
import { addDays, isoWeekRange, weekChartsPath } from "~/utils/isoWeek";
import { getWeekDashboard } from "~/utils/mongo";
import { planWeekFor, todayUtc } from "~/utils/plan";
import { weekBlocks } from "~/utils/sessions";

const monthDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

export async function loader({ params }: { params: { year: string; week: string } }) {
  const monday = isoWeekRange(parseInt(params.year), parseInt(params.week)).from;
  const today = todayUtc();
  // One promise for the page; a week still to come has no data.
  const data: Promise<WeekDashboard | null> = monday <= today ? getWeekDashboard(monday) : Promise.resolve(null);
  return { data, plan: planWeekFor(monday) ?? null, today, monday };
}

export const meta = ({ params }: { params: { year: string; week: string } }) => [
  { title: `Semaine du ${monthDate(isoWeekRange(parseInt(params.year), parseInt(params.week)).from)} · Jean Cours` },
];

/** The week's metrics, hours and D+ « prévu » in a shock week that stays near its plan. */
const shownMetrics = (week: WeekDashboard, plan: PlanWeek | null, monday: string) =>
  withShockWeeks(
    week.metrics,
    new Map(plan?.shock ? [[monday, { hours: plan.run_hours, dplus: plan.elevation_gain_m }]] : []),
    new Map([[monday, { hours: week.totals.hours.value, dplus: week.totals.dplus.value }]]),
    monday
  );

const Meters = ({ value }: { value: number }) => (
  <NumberFormatter value={Math.round(value)} thousandSeparator=" " suffix=" m" />
);

/** The plan's totals against what is done, and the « Reste » card. */
function PlanTotals({ plan, week, ticked }: { plan: PlanWeek; week: WeekDashboard | null; ticked: Amount[] }) {
  const done = { hours: week?.totals.hours.value ?? 0, dplus: week?.totals.dplus.value ?? 0 };
  const target = { hours: plan.run_hours, dplus: plan.elevation_gain_m };
  const left = remaining(target, done, ticked);
  return (
    <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
      <Card>
        <Text fw={600} c="dimmed">
          Reste
        </Text>
        <Text fz={20} fw={700}>
          {formatHoursMinutes(left.hours)} · <Meters value={left.dplus} />
        </Text>
      </Card>
      <ProgressCard
        label="Course"
        done={week?.totals.hours.display ?? formatHoursMinutes(0)}
        target={formatHoursMinutes(target.hours)}
        ratio={target.hours > 0 ? done.hours / target.hours : 1}
      />
      <ProgressCard
        label="D+"
        done={week?.totals.dplus.display ?? <Meters value={0} />}
        target={<Meters value={target.dplus} />}
        ratio={target.dplus > 0 ? done.dplus / target.dplus : 1}
      />
    </SimpleGrid>
  );
}

export default function WeekCharts() {
  const { data, plan, today, monday } = useLoaderData<typeof loader>();
  // Indexes of the session blocks ticked on the page.
  const [ticked, setTicked] = useState<number[]>([]);
  const blocks = plan ? weekBlocks(plan) : [];
  const toggle = (i: number) => setTicked(ticked.includes(i) ? ticked.filter((j) => j !== i) : [...ticked, i]);
  const tickedAmounts = blocks.flatMap((block, i) => (ticked.includes(i) && block.amount ? [block.amount] : []));
  // Days to the race from today in the current week, from the Monday in any other.
  const badgeDay = monday <= today && today <= addDays(monday, 6) ? today : monday;

  return (
    <Stack gap={20}>
      <PageHeader
        title={`Semaine du ${monthDate(monday)}`}
        previous={{ label: "Semaine précédente", to: weekChartsPath(addDays(monday, -7)) }}
        next={{ label: "Semaine suivante", to: weekChartsPath(addDays(monday, 7)) }}
        year={plan?.year ?? null}
        day={badgeDay}
      />
      <Deferred resolve={data}>
        {(week) => week && <ActiveAlerts metrics={shownMetrics(week, plan, monday)} />}
      </Deferred>
      {plan && (
        <>
          <SectionLabel>Séances</SectionLabel>
          <SessionBlocks blocks={blocks} ticked={ticked} onToggle={toggle} />
          <Deferred resolve={data}>{(week) => <PlanTotals plan={plan} week={week} ticked={tickedAmounts} />}</Deferred>
        </>
      )}
      <Deferred
        resolve={data}
        fallback={PageLoader}
        error={<AsyncError title="Impossible de charger les données de la semaine" />}
      >
        {(week) => week && <MetricSections metrics={shownMetrics(week, plan, monday)} daily />}
      </Deferred>
    </Stack>
  );
}
