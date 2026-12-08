import React from "react";
import { useLoaderData, useSearchParams } from "react-router";
import { Stack, Tabs, Text, Title } from "@mantine/core";
import StrengthSessionCard from "~/components/plan/strengthSessionCard";
import { planWeekFor, SEASON, todayUtc } from "~/utils/plan";

// The strength phase of today's plan week opens by default.
export async function loader() {
  return { currentPhase: planWeekFor(todayUtc())?.strength.phase ?? SEASON.strength_phases[0].id };
}

export default function Renfo() {
  const { currentPhase } = useLoaderData() as { currentPhase: string };
  const [searchParams, setSearchParams] = useSearchParams();
  const phase = searchParams.get("phase") ?? currentPhase;

  // Variants are listed under the session they come from.
  const variantNotes = (sessionId: string) =>
    Object.values(SEASON.strength_session_variants)
      .filter((variant) => variant.base === sessionId)
      .map((variant) => `Variante : ${variant.label}`);

  return (
    <Stack gap="md">
      <Title order={1}>Renfo</Title>
      <Text c="dimmed">Les séances de la saison, phase par phase. Le plan de chaque semaine dit lesquelles faire.</Text>
      <Tabs
        value={phase}
        onChange={(value) => value && setSearchParams({ phase: value }, { preventScrollReset: true, replace: true })}
      >
        <Tabs.List>
          {SEASON.strength_phases.map((entry) => (
            <Tabs.Tab key={entry.id} value={entry.id}>
              {entry.label}{" "}
              <Text span c="dimmed" fz="xs">
                sem. {entry.weeks[0]}-{entry.weeks[1]}
              </Text>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {SEASON.strength_phases.map((entry) => (
          <Tabs.Panel key={entry.id} value={entry.id} pt="lg">
            <Stack gap="lg">
              {SEASON.strength_sessions.map((session) => (
                <StrengthSessionCard
                  key={session.id}
                  id={session.id}
                  title={session.title}
                  when={session.when}
                  duration={session.duration}
                  warmup={session.warmup}
                  exercises={session.by_phase[entry.id] ?? []}
                  notes={variantNotes(session.id)}
                />
              ))}
            </Stack>
          </Tabs.Panel>
        ))}
      </Tabs>
    </Stack>
  );
}
