import React from "react";
import { AppShell, Burger, Button, Container, Group, Stack, ThemeIcon, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { NavLink, useLocation } from "react-router";
import { Run } from "tabler-icons-react";

const LINKS = [
  { link: "/", label: "Accueil" },
  { link: "/weekCharts", label: "Semaine" },
  { link: "/charts", label: "Saison" },
  { link: "/renfo", label: "Renfo" },
];

/** Header with the site's tabs; on small screens they move to a burger menu. */
export function AppLayout({ children }: { children: React.ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();
  // "/weekCharts/2026/50" belongs to the "/weekCharts" tab; "/" only to itself.
  const isActive = (link: string) => (link === "/" ? pathname === "/" : pathname.startsWith(link));
  const links = LINKS.map(({ link, label }) => (
    <Button
      key={link}
      component={NavLink}
      to={link}
      variant={isActive(link) ? "light" : "subtle"}
      justify="flex-start"
      onClick={close}
    >
      {label}
    </Button>
  ));

  return (
    <AppShell
      padding="md"
      header={{ height: 60 }}
      navbar={{ width: 220, breakpoint: "md", collapsed: { mobile: !opened, desktop: true } }}
    >
      <AppShell.Header bg="light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-6))">
        <Container h="100%">
          <Group h="100%" justify="space-between">
            <Group gap="xs">
              <ThemeIcon size="lg" radius="xl">
                <Run size={22} />
              </ThemeIcon>
              <Title order={4}>Jean Cours</Title>
            </Group>
            <Group visibleFrom="md" gap={4}>
              {links}
            </Group>
            <Burger hiddenFrom="md" opened={opened} onClick={toggle} aria-label="Menu" />
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Navbar p="md">
        <Stack gap={4}>{links}</Stack>
      </AppShell.Navbar>
      <AppShell.Main bg="var(--jc-page)">
        <Container p="0">{children}</Container>
      </AppShell.Main>
    </AppShell>
  );
}
