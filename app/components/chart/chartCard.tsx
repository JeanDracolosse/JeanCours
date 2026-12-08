import React from "react";
import { Accordion, Card, Title, useMantineTheme } from "@mantine/core";

/**
 * The site's block: a bordered card whose header opens a description.
 * @param props.id Anchor for the side navbar.
 * @param props.icon Icon drawer, called with the primary color and a size.
 */
export default function ChartCard({
  id,
  title,
  icon,
  description,
  children,
}: {
  id: string;
  title: string;
  icon: (iconColor: string, size: number) => JSX.Element;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  const theme = useMantineTheme();
  const iconColor = theme.colors[theme.primaryColor][6];
  return (
    <div id={id}>
      <Card withBorder radius="md">
        <Card.Section>
          <Accordion mb="md" variant="default">
            <Accordion.Item value={title}>
              <Accordion.Control icon={icon(iconColor, 36)}>
                <Title order={3} style={{ color: "var(--mantine-color-text)" }}>
                  {title}
                </Title>
              </Accordion.Control>
              <Accordion.Panel>{description}</Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Card.Section>
        {children}
      </Card>
    </div>
  );
}
