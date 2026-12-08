import React from "react";
import { Box, Card, Divider, List, Stack, Table, Text, Title } from "@mantine/core";
import type { StrengthExercise } from "~/interfaces";

/**
 * One strength session: when, how long, warm-up and its exercises.
 * @param props.id Anchor (`renfo-<id>`), so the week page can link to it.
 * @param props.notes Extra lines under the header (e.g. the session's variants).
 */
export default function StrengthSessionCard({
  id,
  title,
  when,
  duration,
  warmup,
  exercises,
  notes = [],
}: {
  id: string;
  title: string;
  when: string;
  duration: string;
  warmup?: string;
  exercises: StrengthExercise[];
  notes?: string[];
}) {
  const detailed = exercises.some((exercise) => exercise.tempo || exercise.rest || exercise.load);
  return (
    <Card withBorder radius="md" id={`renfo-${id}`}>
      <Title order={3}>
        {title}{" "}
        <Text span c="dimmed" inherit fz="md" fw={400}>
          {duration}
        </Text>
      </Title>
      <Text c="dimmed">{when}</Text>
      {warmup && <Text mt="xs">{warmup}</Text>}
      {notes.map((note) => (
        <Text key={note} mt="xs" c="dimmed" fs="italic">
          {note}
        </Text>
      ))}
      <Divider my="sm" />
      {/* Phones get a compact list; the table needs about 800 px. */}
      <Stack gap="sm" hiddenFrom={detailed ? "sm" : undefined}>
        {exercises.map((exercise, i) => (
          <Box
            key={`${exercise.name}-${i}`}
            pl={exercise.superset_with_previous ? "md" : 0}
            style={
              exercise.superset_with_previous
                ? { borderLeft: "2px solid var(--mantine-color-primaryColor-6)" }
                : undefined
            }
          >
            <Text fw={600}>
              {exercise.block !== undefined && !exercise.superset_with_previous && `${exercise.block}. `}
              {exercise.name}{" "}
              <Text span c="dimmed" fw={400}>
                {exercise.sets}
              </Text>
            </Text>
            {(exercise.tempo || exercise.rest || exercise.load) && (
              <Text size="sm">
                {[
                  exercise.tempo, // "90 s" reads as "repos 90 s"; "pendant le repos" or "enchaîné" stay as they are.
                  exercise.rest && (/^\d/.test(exercise.rest) ? `repos ${exercise.rest}` : exercise.rest),
                  exercise.load,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            )}
            {exercise.how && exercise.how.length > 0 && (
              <Text size="sm" c="dimmed">
                {exercise.how.join(" · ")}
              </Text>
            )}
            {exercise.warning && (
              <Text size="sm" c="orange">
                {exercise.warning}
              </Text>
            )}
            {exercise.progression && (
              <Text size="xs" c="dimmed">
                Progression : {exercise.progression}
              </Text>
            )}
          </Box>
        ))}
      </Stack>
      {detailed && (
        <Box visibleFrom="sm">
          <Table.ScrollContainer minWidth={800}>
            <Table verticalSpacing="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Bloc</Table.Th>
                  <Table.Th>Exercice</Table.Th>
                  <Table.Th>Séries</Table.Th>
                  <Table.Th>Tempo</Table.Th>
                  <Table.Th>Repos</Table.Th>
                  <Table.Th>Charge</Table.Th>
                  <Table.Th>Progression</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {exercises.map((exercise, i) => (
                  <Table.Tr key={`${exercise.name}-${i}`}>
                    <Table.Td>
                      {exercise.superset_with_previous ? (
                        <Text c="primaryColor" title="Enchaîné avec le précédent, sans pause">
                          ↳
                        </Text>
                      ) : (
                        exercise.block
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text fw={600}>{exercise.name}</Text>
                      {exercise.how && exercise.how.length > 0 && (
                        <List size="sm" c="dimmed">
                          {exercise.how.map((line) => (
                            <List.Item key={line}>{line}</List.Item>
                          ))}
                        </List>
                      )}
                      {exercise.warning && (
                        <Text size="sm" c="orange">
                          {exercise.warning}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>{exercise.sets}</Table.Td>
                    <Table.Td>{exercise.tempo ?? "–"}</Table.Td>
                    <Table.Td>{exercise.rest ?? "–"}</Table.Td>
                    <Table.Td>{exercise.load ?? "–"}</Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {exercise.progression ?? "–"}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Box>
      )}
    </Card>
  );
}
