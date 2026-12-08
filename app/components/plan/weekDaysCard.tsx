import React from "react";
import { Anchor, Box, Paper, SimpleGrid, Table, Text } from "@mantine/core";
import { NavLink } from "react-router";
import { ListDetails } from "tabler-icons-react";
import ChartCard from "~/components/chart/chartCard";
import type { MetricValue, PlanWeek } from "~/interfaces";
import { formatDuration, formatKm, formatMeters, shortDayDate } from "~/utils/formatters";
import { weekSessions, type WeekSession } from "~/utils/plan";

function SessionTile({ session, phase }: { session: WeekSession; phase: string }) {
  return (
    <Paper withBorder radius="md" p={{ base: "xs", sm: "sm" }}>
      <Text c="dimmed" fz="xs" fw={500}>
        {session.day}
      </Text>
      <Text fw={700}>
        {session.strengthId ? (
          <Anchor component={NavLink} to={`/renfo?phase=${phase}#renfo-${session.strengthId}`} inherit>
            {session.title}
          </Anchor>
        ) : (
          session.title
        )}
      </Text>
      <Text fz="sm">{session.detail}</Text>
    </Paper>
  );
}

/**
 * The week in detail: the specific sessions of the plan (Daniels, long run, big strength sessions), then the runs done.
 * @param props.plan The plan week, or null outside the plan (runs only).
 * @param props.runs Per-run values (`duration`, `distance`, `elevationGain`), aligned with `startTimes`.
 * @param props.names Name of each run, aligned with `startTimes`.
 */
export default function WeekDaysCard({
  plan,
  runs,
  names,
  startTimes,
}: {
  plan: PlanWeek | null;
  runs: Record<string, MetricValue[]>;
  names: (string | null)[];
  startTimes: string[];
}) {
  const sessions = plan ? weekSessions(plan) : [];

  return (
    <ChartCard
      id="detail"
      title="Détail"
      icon={(color, size) => <ListDetails size={size} strokeWidth={1.5} color={color} />}
      description={
        <Text>
          Les séances spécifiques du plan cette semaine, avec le jour prévu par la semaine type, puis chaque sortie de
          la montre.
        </Text>
      }
    >
      {sessions.length > 0 && (
        <SimpleGrid
          cols={{ base: 1, sm: 2, lg: Math.min(sessions.length, 4) }}
          spacing="sm"
          m={{ base: "xs", sm: "md" }}
        >
          {sessions.map((session) => (
            <SessionTile
              key={`${session.kind}-${session.title}`}
              session={session}
              phase={plan?.strength.phase ?? ""}
            />
          ))}
        </SimpleGrid>
      )}
      <Box mx={{ base: "xs", sm: "md" }} mb="md">
        {startTimes.length === 0 ? (
          <Text c="dimmed">Pas encore de sortie cette semaine.</Text>
        ) : (
          <Table verticalSpacing="xs" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Jour</Table.Th>
                <Table.Th>Sortie</Table.Th>
                <Table.Th ta="right">Durée</Table.Th>
                <Table.Th ta="right">Distance</Table.Th>
                <Table.Th ta="right">D+</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {startTimes.map((start, i) => (
                <Table.Tr key={`${start}-${i}`}>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>{shortDayDate(start)}</Table.Td>
                  <Table.Td>{names[i] ?? "Sortie"}</Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                    {formatDuration(runs.duration?.[i] ?? 0)}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                    {formatKm((runs.distance?.[i] ?? 0) / 1000)}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: "nowrap" }}>
                    {formatMeters(runs.elevationGain?.[i] ?? 0)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Box>
    </ChartCard>
  );
}
