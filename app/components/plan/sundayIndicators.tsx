import React from "react";
import { Anchor, Table, Text } from "@mantine/core";
import { NavLink } from "react-router";
import type { Indicator } from "~/interfaces";
import {
  formatHours,
  formatMeters,
  formatNumber,
  formatSigned,
  formatSignedPercent,
  shortDate,
} from "~/utils/formatters";
import { weekChartsPath } from "~/utils/isoWeek";
import type { WeekProgress } from "~/utils/planProgress";
import { StatusBadge } from "./statusBadge";

function Cell({ indicator, format }: { indicator: Indicator; format: (value: number) => string }) {
  if (indicator.value === null) return <Text c="dimmed">–</Text>;
  return <StatusBadge status={indicator.status}>{format(indicator.value)}</StatusBadge>;
}

/**
 * One row per finished week, latest first. Weeks outside the plan have no volume target.
 * @param props.weeks From `finishedWeeks`.
 */
export default function SundayIndicators({ weeks }: { weeks: WeekProgress[] }) {
  if (weeks.length === 0) {
    return <Text c="dimmed">Pas encore de semaine terminée.</Text>;
  }
  return (
    <Table.ScrollContainer minWidth={840}>
      <Table highlightOnHover verticalSpacing="sm" style={{ whiteSpace: "nowrap" }}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Semaine</Table.Th>
            <Table.Th>Type</Table.Th>
            <Table.Th>Heures</Table.Th>
            <Table.Th>D+</Table.Th>
            <Table.Th>Km vs 3 sem.</Table.Th>
            <Table.Th>Forme (Δ CTL)</Table.Th>
            <Table.Th>Fraîcheur (TSB)</Table.Th>
            <Table.Th>Monotonie</Table.Th>
            <Table.Th>Repos</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {weeks.map((week) => (
            <Table.Tr key={week.start}>
              <Table.Td>
                <Anchor component={NavLink} to={weekChartsPath(week.start)}>
                  {week.plan ? `${week.plan.week} · ` : ""}
                  {shortDate(week.start)}
                </Anchor>
              </Table.Td>
              <Table.Td>{week.plan ? week.plan.week_type_label : <Text c="dimmed">Hors plan</Text>}</Table.Td>
              <Table.Td>
                {week.doneHours === undefined ? (
                  <Text c="dimmed">–</Text>
                ) : week.plan ? (
                  <StatusBadge status={week.volume.status}>
                    {formatHours(week.doneHours)} / {formatHours(week.plan.run_hours)}
                    {week.volume.value !== null && ` (${formatSignedPercent(week.volume.value)})`}
                  </StatusBadge>
                ) : (
                  formatHours(week.doneHours)
                )}
              </Table.Td>
              <Table.Td>
                {week.doneElevation === undefined
                  ? "–"
                  : week.plan
                    ? `${Math.round(week.doneElevation)} / ${formatMeters(week.plan.elevation_gain_m)}`
                    : formatMeters(week.doneElevation)}
              </Table.Td>
              <Table.Td>
                <Cell indicator={week.km} format={formatSignedPercent} />
              </Table.Td>
              <Table.Td>
                <Cell indicator={week.ctl} format={formatSigned} />
              </Table.Td>
              <Table.Td>
                <Cell indicator={week.tsb} format={formatNumber} />
              </Table.Td>
              <Table.Td>
                <Cell indicator={week.monotony} format={formatNumber} />
              </Table.Td>
              <Table.Td>
                <Cell indicator={week.rest} format={(value) => `${value} j`} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
