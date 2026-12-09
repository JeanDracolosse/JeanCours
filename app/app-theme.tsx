import React from "react";
import {
  ColorSchemeScript,
  createTheme,
  DEFAULT_THEME,
  type MantineColorsTuple,
  MantineProvider,
  mergeMantineTheme,
  type MantineProviderProps,
} from "@mantine/core";
import { AppLayout } from "./components/layout/appLayout";

// Shades around #3bceac (index 6). Other colors are Mantine's own: orange, red, teal, gray.
const primaryColor: MantineColorsTuple = [
  "#e5fcf6",
  "#d3f6ed",
  "#a8ecda",
  "#79e1c6",
  "#54d8b5",
  "#43d3ae",
  "#3bceac",
  "#2db697",
  "#1fa285",
  "#008c72",
];

const theme = mergeMantineTheme(
  DEFAULT_THEME,
  createTheme({ colors: { primaryColor }, primaryColor: "primaryColor", primaryShade: { light: 6, dark: 8 } })
);

export function AppTheme({ children, ...props }: MantineProviderProps) {
  return (
    <>
      <ColorSchemeScript defaultColorScheme="auto" />
      <MantineProvider theme={theme} {...props} defaultColorScheme="auto">
        <AppLayout>{children}</AppLayout>
      </MantineProvider>
    </>
  );
}
