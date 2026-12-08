import React from "react";
import { useLoaderData, useSearchParams } from "react-router";
import { Stack, Tabs, Title } from "@mantine/core";
import StrengthSessionCard from "~/components/plan/strengthSessionCard";
import { currentOrNextPlan, PLANS, RENFO, todayUtc } from "~/utils/plan";
import { strengthVersion } from "~/utils/planFile";

// Every strength session of app/data/renfo.yaml. The version of the last week with renfo up to today, in the plan in
// progress (or else the next one, or else the last one), opens by default (the race week has none).
export async function loader() {
  const today = todayUtc();
  const plan = currentOrNextPlan(today) ?? PLANS[PLANS.length - 1];
  const week = plan?.weeks.filter((entry) => entry.start <= today && entry.strength.length > 0).pop();
  return { currentVersion: week ? strengthVersion(week.strength[0]) : null };
}

export const meta = () => [{ title: "Renfo · Jean Cours" }];

export default function Renfo() {
  const { currentVersion } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const library = RENFO;

  // One tab per version (A-1, B-1, mixte-1 → 1); sessions without a number go in « Autres » (0).
  const versionOf = (id: string) => strengthVersion(id) ?? 0;
  const versions = [...new Set(library.sessions.map((session) => versionOf(session.id)))];
  const tab = searchParams.get("version") ?? String(currentVersion ?? versions[0]);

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
              {version ? `Version ${version}` : "Autres"}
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
                    duration={session.duration}
                    warmup={session.warmup}
                    exercises={session.exercises}
                  />
                ))}
            </Stack>
          </Tabs.Panel>
        ))}
      </Tabs>
    </Stack>
  );
}
