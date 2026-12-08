import React from "react";
import {
  ColorSchemeScript,
  createTheme,
  DEFAULT_THEME,
  MantineProvider,
  mergeMantineTheme,
  type MantineProviderProps,
} from "@mantine/core";
import { AppLayout } from "./components/layout/appLayout";

import { generateColors } from "@mantine/colors-generator";

const appTheme = createTheme({
  colors: {
    primaryColor: generateColors("#3bceac"),
    chart1Color: generateColors("#0ead69"),
    chart2Color: generateColors("#3bceac"),
    chart3Color: generateColors("#ffd23f"),
    chart4Color: generateColors("#ee4266"),
    chart5Color: generateColors("#540d6e"),
  },
  primaryColor: "primaryColor",
  primaryShade: { light: 6, dark: 8 },
});

const theme = mergeMantineTheme(DEFAULT_THEME, appTheme);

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
