// Page frame shared by the week and season pages: header with arrows, deferred parts of the loader data.
import React, { Suspense } from "react";
import { Await, Link, useAsyncError } from "react-router";
import { ActionIcon, Badge, Flex, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft, ArrowRight } from "tabler-icons-react";
import { planProgress } from "~/utils/plan";

type Arrow = { label: string; to: string | null };

function ArrowLink({ arrow, children }: { arrow: Arrow; children: React.ReactNode }) {
  const props = { variant: "light", size: 44, radius: 8, "aria-label": arrow.label } as const;
  // A disabled link would still navigate: without a target, a plain disabled button.
  return arrow.to === null ? (
    <ActionIcon {...props} disabled>
      {children}
    </ActionIcon>
  ) : (
    <ActionIcon {...props} component={Link} to={arrow.to}>
      {children}
    </ActionIcon>
  );
}

/**
 * Page title between a previous and a next arrow, with the plan badges under it (« S14 / 32 », « J-129 »).
 * @param props.next `to: null` disables the arrow.
 * @param props.year The season's race year, @param props.day the day the badges are for.
 */
export function PageHeader({
  title,
  previous,
  next,
  year,
  day,
}: {
  title: React.ReactNode;
  previous: Arrow;
  next: Arrow;
  year: number | null;
  day: string;
}) {
  const progress = year === null ? null : planProgress(year, day);
  return (
    <Group gap={16} wrap="nowrap">
      <ArrowLink arrow={previous}>
        <ArrowLeft size={22} />
      </ArrowLink>
      <Stack gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
        <Title order={1} fz={{ base: 24, sm: 32 }} ta="center">
          {title}
        </Title>
        {progress && (
          <Group gap={8} justify="center">
            {progress.week && (
              <Badge variant="light" size="lg">
                S{progress.week} / {progress.weeks}
              </Badge>
            )}
            {progress.days >= 0 && (
              <Badge variant="light" size="lg">
                J-{progress.days}
              </Badge>
            )}
          </Group>
        )}
      </Stack>
      <ArrowLink arrow={next}>
        <ArrowRight size={22} />
      </ArrowLink>
    </Group>
  );
}

/** The spinner of a part still loading. */
export const PageLoader = (
  <Flex justify="center">
    <Loader size={50} />
  </Flex>
);

/** What a part shows when its data failed to load. */
export function AsyncError({ title }: { title: string }) {
  const error = useAsyncError();
  return (
    <Stack>
      <Title order={4}>{title}</Title>
      <Text c="dimmed">{error instanceof Error ? error.message : String(error)}</Text>
    </Stack>
  );
}

/**
 * A part of the page drawn from the loader's promise, once it resolves.
 * @param props.fallback Shown while loading; nothing by default.
 * @param props.error Shown on failure; nothing by default.
 */
export function Deferred<T>({
  resolve,
  fallback = null,
  error = null,
  children,
}: {
  resolve: Promise<T>;
  fallback?: React.ReactNode;
  error?: React.ReactNode;
  children: (value: T) => React.ReactNode;
}) {
  return (
    <Suspense fallback={fallback}>
      <Await resolve={resolve} errorElement={error}>
        {children}
      </Await>
    </Suspense>
  );
}
