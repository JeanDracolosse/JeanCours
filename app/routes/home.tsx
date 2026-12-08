import React from "react";
import { Shoe } from "tabler-icons-react";
import { Anchor, Container, Flex, Image, List, Text, ThemeIcon, Title } from "@mantine/core";
import { NavLink } from "react-router";
export default function Home() {
  return (
    <Flex>
      <Container>
        <Title order={1}>
          L’incroyable{" "}
          <Text span c="primaryColor" inherit>
            Jean Cours
          </Text>
          ,
        </Title>
        <Title order={2}>ou l’histoire de mon alternative nulle à Strava</Title>
        <Text c="dimmed" mt="md">
          Tout est parti d’une simple interdiction d’accéder à mon Drive depuis mon lieu de travail ...
        </Text>
        <Text mt="md">
          Le site est fait pour que je puisse suivre au jour le jour mon entraînement de course à pied et planifier mes
          sorties. Et si je me sens l’âme d’un data analysist, pourquoi pas aussi exploiter un peu ces données.
        </Text>
        <Text mt="md">On y trouve les sections suivantes:</Text>
        <List
          mt={30}
          spacing="sm"
          size="sm"
          icon={
            <ThemeIcon size={20} radius="xl">
              <Shoe size={12} />
            </ThemeIcon>
          }
        >
          <List.Item>
            <Anchor component={NavLink} to="/weekCharts" fw={700}>
              Semaine
            </Anchor>{" "}
            – le plan de la semaine en cours, ce qui reste à faire, la forme, et chaque sortie
          </List.Item>
          <List.Item>
            <Anchor component={NavLink} to="/charts" fw={700}>
              Saison
            </Anchor>{" "}
            – le plan contre le réalisé, la forme et la fatigue, les repères du dimanche et les métriques par semaine
          </List.Item>
          <List.Item>
            <Anchor component={NavLink} to="/renfo" fw={700}>
              Renfo
            </Anchor>{" "}
            – les séances de renfo A, B et mixte, phase par phase
          </List.Item>
        </List>
      </Container>
      <Image src="/home.jpg" radius="md" visibleFrom="md" maw="40%" fit="cover" />
    </Flex>
  );
}
