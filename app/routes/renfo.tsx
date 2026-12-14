import React from "react";
import { Stack, Title } from "@mantine/core";
import StrengthSessionCard from "~/components/plan/strengthSessionCard";
import { RENFO } from "~/utils/plan";

export const meta = () => [{ title: "Renfo · Jean Cours" }];

// Every strength session of app/data/renfo.yaml, in the file's order.
export default function Renfo() {
  return (
    <Stack gap={20}>
      <Title order={1} fz={{ base: 24, sm: 32 }}>
        Renfo
      </Title>
      <Stack gap={16}>
        {RENFO.sessions.map((session) => (
          <StrengthSessionCard key={session.name} {...session} />
        ))}
      </Stack>
    </Stack>
  );
}
