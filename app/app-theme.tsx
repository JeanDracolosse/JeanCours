import React from "react";
import {
  ColorSchemeScript,
  createTheme,
  type CSSVariablesResolver,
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

// Colors of the week and season pages (gauges, status pills, alert cells and cards, session tags), as --jc-* variables.
const SHARED = {
  "--jc-pill-ok": "#087f5b",
  "--jc-pill-orange": "#f76707",
  "--jc-pill-red": "#c92a2a",
  "--jc-pill-on-ok": "#ffffff",
  "--jc-pill-on-orange": "#1f1300",
  "--jc-pill-on-red": "#ffffff",
  "--jc-border-orange": "#f76707",
  "--jc-border-red": "#c92a2a",
  "--jc-cell-red": "#c92a2a",
};

const LIGHT = {
  "--jc-accent": "#0f8f74",
  "--jc-page": "#f1f3f5",
  "--jc-mark": "#1f2328",
  "--jc-zone-gray": "#e9ecef",
  "--jc-zone-orange": "#ffd8a8",
  "--jc-zone-red": "#ffc9c9",
  "--jc-text-orange": "#a63c06",
  "--jc-text-red": "#b02020",
  "--jc-cell-ok": "#e9ecef",
  "--jc-cell-orange": "#f76707",
  "--jc-bg-orange": "#fff0e0",
  "--jc-bg-red": "#ffe9e9",
  "--jc-planned": "#adb5bd",
  "--jc-tag-daniels-bg": "#e3f6f0",
  "--jc-tag-daniels": "#0b6e4f",
  "--jc-tag-renfo-bg": "#edf2ff",
  "--jc-tag-renfo": "#3b5bdb",
  "--jc-tag-longue-bg": "#e7f5ff",
  "--jc-tag-longue": "#1864ab",
  "--jc-tag-footing-bg": "#dfe3e8",
  "--jc-tag-footing": "#3d434a",
};

const DARK = {
  "--jc-accent": "#3bceac",
  "--jc-page": "#141517",
  "--jc-mark": "#f1f3f5",
  "--jc-zone-gray": "#2f3237",
  "--jc-zone-orange": "#6b3d12",
  "--jc-zone-red": "#6e2222",
  "--jc-text-orange": "#ffa94d",
  "--jc-text-red": "#ff8787",
  "--jc-cell-ok": "#2c2e33",
  "--jc-cell-orange": "#fd7e14",
  "--jc-bg-orange": "#3d2408",
  "--jc-bg-red": "#401515",
  "--jc-planned": "#5c5f66",
  "--jc-tag-daniels-bg": "#1b3631",
  "--jc-tag-daniels": "#63e6be",
  "--jc-tag-renfo-bg": "#23284a",
  "--jc-tag-renfo": "#91a7ff",
  "--jc-tag-longue-bg": "#1b3048",
  "--jc-tag-longue": "#74c0fc",
  "--jc-tag-footing-bg": "#2c2e33",
  "--jc-tag-footing": "#c1c2c5",
};

const resolver: CSSVariablesResolver = () => ({ variables: SHARED, light: LIGHT, dark: DARK });

export function AppTheme({ children, ...props }: MantineProviderProps) {
  return (
    <>
      <ColorSchemeScript defaultColorScheme="auto" />
      <MantineProvider theme={theme} cssVariablesResolver={resolver} {...props} defaultColorScheme="auto">
        <AppLayout>{children}</AppLayout>
      </MantineProvider>
    </>
  );
}
