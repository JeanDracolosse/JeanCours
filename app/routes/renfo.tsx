import React from "react";
import { useLoaderData, useSearchParams } from "react-router";
import { Stack, Tabs, Text, Title } from "@mantine/core";
import StrengthSessionCard from "~/components/plan/strengthSessionCard";
import { currentOrNextPlan, planFor, PLANS, todayUtc } from "~/utils/plan";
import { strengthVersion } from "~/utils/planFile";

// The renfo of the plan in progress, or else the next one, or else the last one. The version of the last week with
// renfo up to today opens by default (the race week has none).
export async function loader() {
  const today = todayUtc();
  const plan = currentOrNextPlan(today) ?? PLANS[PLANS.length - 1];
  const week = plan?.weeks.filter((entry) => entry.start <= today && entry.strength.length > 0).pop();
  const version = plan && week ? strengthVersion(plan.renfo, week.strength[0]) : null;
  return { year: plan?.year ?? null, currentVersion: version };
}

export const meta = () => [{ title: "Renfo · Jean Cours" }];

export default function Renfo() {
  const { year, currentVersion } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const plan = year === null ? undefined : planFor(year);
  if (!plan) return <Title order={1}>Renfo</Title>;
  const library = plan.renfo;

  // One tab per version (A-1, B-1, mixte-1 → 1); sessions without a number go in « Autres » (0).
  const versionOf = (id: string) => strengthVersion(library, id) ?? 0;
  const versions = [...new Set(library.sessions.map((session) => versionOf(session.id)))];
  // The weeks where a version is used, « sem. 1-9 ».
  const weeksOf = (version: number) => {
    const used = plan.weeks.filter((week) => week.strength.some((id) => versionOf(id) === version));
    return used.length ? `sem. ${used[0].week}-${used[used.length - 1].week}` : null;
  };
  const tab = searchParams.get("version") ?? String(currentVersion ?? versions[0]);
  // Variants are listed under the session they come from.
  const variantNotes = (sessionId: string) =>
    Object.values(library.variants)
      .filter((variant) => variant.base === sessionId)
      .map((variant) => `Variante : ${variant.label}`);

  return (
    <Stack gap={20}>
      <Title order={1} fz={{ base: 24, sm: 32 }}>
        Renfo
      </Title>
      <Tabs
        value={tab}
        onChange={(value) => value && setSearchParams({ version: value }, { preventScrollReset: true, replace: true })}
      >
        <Tabs.List>
          {versions.map((version) => (
            <Tabs.Tab key={version} value={String(version)}>
              {version ? `Version ${version}` : "Autres"}{" "}
              <Text span c="dimmed" fz="xs">
                {weeksOf(version)}
              </Text>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {versions.map((version) => (
          <Tabs.Panel key={version} value={String(version)} pt="lg">
            <Stack gap={16}>
              {library.sessions
                .filter((session) => versionOf(session.id) === version)
                .map((session) => (
                  <StrengthSessionCard
                    key={session.id}
                    id={session.id}
                    title={session.title}
                    warmup={session.warmup}
                    exercises={session.exercises}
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
