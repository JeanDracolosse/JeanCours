import React from "react";
import { useLoaderData, useNavigate } from "react-router";
import { BarChart, type ChartReferenceLineProps } from "@mantine/charts";
import { NumberFormatter, SimpleGrid, Stack } from "@mantine/core";
import { ActiveAlerts } from "~/components/dashboard/activeAlerts";
import { MetricSections } from "~/components/dashboard/metricCard";
import { AsyncError, Deferred, PageHeader, PageLoader } from "~/components/dashboard/page";
import { ProgressCard } from "~/components/dashboard/progressCard";
import { Card, SectionLabel } from "~/components/dashboard/ui";
import type { SeasonDashboard, SeasonPlan } from "~/interfaces";
import { weekBars, withShockWeeks } from "~/utils/dashboard";
import { formatHoursMinutes } from "~/utils/hours";
import { addDays, weekChartsPath } from "~/utils/isoWeek";
import { getSeasonDashboard } from "~/utils/mongo";
import { planFor, todayUtc } from "~/utils/plan";
import { currentSeasonYear, lastPlanYear, seasonFor } from "~/utils/season";

export async function loader({ params }: { params: { year?: string } }) {
  const today = todayUtc();
  const asked = Number(params.year);
  if (params.year !== undefined && !(Number.isInteger(asked) && asked >= 2000 && asked <= 2100))
    throw new Response("Saison introuvable", { status: 404 });
  const year = params.year === undefined ? currentSeasonYear(today) : asked;
  const season = seasonFor(year);
  // One promise for the page; a season still to come has no data yet.
  const data: Promise<SeasonDashboard | null> =
    season.from > today
      ? Promise.resolve(null)
      : getSeasonDashboard({ from: season.from, to: season.to < today ? season.to : today });
  return {
    data,
    year,
    hasPlan: Boolean(season.plan),
    today,
    lastYear: Math.max(lastPlanYear(), currentSeasonYear(today)),
  };
}

export const meta = ({ data }: { data?: { year: number } }) => [{ title: `Saison ${data?.year ?? ""} · Jean Cours` }];

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const shortDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

/** The season's metrics, hours and D+ « prévu » in shock weeks that stay near their plan. */
function shownMetrics(season: SeasonDashboard, plan: SeasonPlan | undefined, today: string) {
  const plans = new Map(
    plan?.weeks.filter((w) => w.shock).map((w) => [w.start, { hours: w.run_hours, dplus: w.elevation_gain_m }])
  );
  const done = new Map(
    season.weeks.map((monday, i) => [monday, { hours: season.hours[i].value, dplus: season.dplus[i].value }])
  );
  // The cards show the last week started by today.
  const shown = season.weeks.filter((monday) => monday <= today).at(-1) ?? season.weeks[0];
  return withShockWeeks(season.metrics, plans, done, shown);
}

const Meters = ({ value }: { value: number }) => (
  <NumberFormatter value={Math.round(value)} thousandSeparator=" " suffix=" m" />
);

/** Done against the whole plan, with the « prévu à date » tick. */
function Totals({ plan, season, today }: { plan: SeasonPlan; season: SeasonDashboard; today: string }) {
  const inPlan = season.weeks.flatMap((monday, i) => (monday >= plan.start ? [i] : []));
  const done = {
    hours: sum(inPlan.map((i) => season.hours[i].value)),
    dplus: sum(inPlan.map((i) => season.dplus[i].value)),
  };
  const target = {
    hours: sum(plan.weeks.map((w) => w.run_hours)),
    dplus: sum(plan.weeks.map((w) => w.elevation_gain_m)),
  };
  const passed = plan.weeks.filter((w) => w.end < today);
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
      <ProgressCard
        label="Course"
        done={formatHoursMinutes(done.hours)}
        target={formatHoursMinutes(target.hours)}
        ratio={done.hours / target.hours}
        planned={sum(passed.map((w) => w.run_hours)) / target.hours}
      />
      <ProgressCard
        label="D+"
        done={<Meters value={done.dplus} />}
        target={<Meters value={target.dplus} />}
        ratio={done.dplus / target.dplus}
        planned={sum(passed.map((w) => w.elevation_gain_m)) / target.dplus}
      />
    </SimpleGrid>
  );
}

/** Planned and done hours, one pair of bars per week; phases and the current week as vertical lines. */
function Weeks({ plan, season, today }: { plan?: SeasonPlan; season: SeasonDashboard | null; today: string }) {
  const navigate = useNavigate();
  // Every plan week, weeks to come included.
  const bars = weekBars(plan?.weeks ?? [], season);
  const data = bars.map((bar) => ({ monday: bar.monday, Prévu: bar.planned, Fait: bar.done }));
  const lines: ChartReferenceLineProps[] = [];
  let first = 0;
  plan?.phases.forEach((phase, i) => {
    // Neighbours with the same name make one phase.
    if (i === 0 || plan.phases[i - 1].name !== phase.name)
      lines.push({ x: plan.weeks[first].start, label: phase.name, color: "gray.6", strokeDasharray: "4 4" });
    first += phase.weeks;
  });
  const current = bars.find((bar) => bar.monday <= today && today <= addDays(bar.monday, 6))?.monday;
  if (current) lines.push({ x: current, color: "dark.4" });
  const series = [...(plan ? [{ name: "Prévu", color: "gray.4" }] : []), { name: "Fait", color: "primaryColor.6" }];
  return (
    <Card>
      <BarChart
        h={260}
        data={data}
        dataKey="monday"
        series={series}
        referenceLines={lines}
        withLegend
        xAxisProps={{ tickFormatter: shortDate }}
        valueFormatter={formatHoursMinutes}
        barChartProps={{
          onClick: (state) => state?.activeLabel && navigate(weekChartsPath(String(state.activeLabel))),
          style: { cursor: "pointer" },
        }}
      />
    </Card>
  );
}

export default function SeasonCharts() {
  const { data, year, hasPlan, today, lastYear } = useLoaderData<typeof loader>();
  const plan = hasPlan ? planFor(year) : undefined;

  return (
    <Stack gap={20}>
      <PageHeader
        title={`Saison ${year}`}
        previous={{ label: "Saison précédente", to: `/charts/${year - 1}` }}
        next={{ label: "Saison suivante", to: year < lastYear ? `/charts/${year + 1}` : null }}
        year={plan ? year : null}
        day={today}
      />
      <Deferred
        resolve={data}
        fallback={PageLoader}
        error={<AsyncError title="Impossible de charger les données de la saison" />}
      >
        {(season) => {
          // A season still to come has no data: its plan alone.
          if (!season)
            return (
              plan && (
                <>
                  <SectionLabel>Semaines</SectionLabel>
                  <Weeks plan={plan} season={null} today={today} />
                </>
              )
            );
          const metrics = shownMetrics(season, plan, today);
          return (
            <>
              <ActiveAlerts metrics={metrics} />
              {plan && (
                <>
                  <SectionLabel>Total</SectionLabel>
                  <Totals plan={plan} season={season} today={today} />
                </>
              )}
              <SectionLabel>Semaines</SectionLabel>
              <Weeks plan={plan} season={season} today={today} />
              <MetricSections metrics={metrics} daily={false} />
            </>
          );
        }}
      </Deferred>
    </Stack>
  );
}
