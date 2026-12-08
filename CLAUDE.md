# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A React Router v7 (framework mode, SSR) training dashboard: a season plan against what was done, weekly tracking indicators, and metric charts (training load, volume, heart-rate/power zones, pace, heart rate, feel) in Highcharts. UI text is in **French**. There is no database access here: all data comes from a separate backend API whose base URL is `BACKEND_URL` (set in `.env`, read server-side via `process.env`). Deployed on Vercel (`vercelPreset()` in [react-router.config.ts](react-router.config.ts)); a Dockerfile also exists.

The backend is a FastAPI app: Swagger at https://jean-cours-backend.vercel.app/docs (spec at `/openapi.json`), source in the sibling repo `../jean-cours-backend`, whose own CLAUDE.md describes the API contract.

## Commands

`node_modules` is installed for Linux, so on this Windows machine run npm scripts through WSL, e.g. `wsl -e bash -lc "cd /mnt/j/Projets/Javascript/jean-cours && npm run typecheck"`. From PowerShell, nested quotes break: put multi-step commands in a script file and run `wsl -e bash <script>`.

- `npm run dev` — dev server with HMR at http://localhost:5173
- `npm run build` / `npm run start` — production build and serve `build/server/index.js`
- `npm run typecheck` — runs `react-router typegen` then `tsc` (route types in `./+types/*` are generated into `.react-router/`; rerun typegen after adding/changing routes)
- `npm run lint` — `eslint app --fix` (modifies files; `npx eslint app` only checks). typescript-eslint + react + prettier plugin
- `npm run format` — prettier (120 char width, LF line endings, trailing commas es5)

There is no test suite.

Known noise when checking:
- `tsc` and `eslint` are clean. In JSX text, write French apostrophes as `’` (or `&apos;`): a plain `'` fails `react/no-unescaped-entities`.
- `core.autocrlf=true` makes the working copy CRLF, so prettier (`endOfLine: lf`) reports `Delete ␍` on every line. The repo stores LF; commits are fine.
- WSL 1: a dev server running in WSL keeps old file contents open. If WSL sees a stale file after an edit from Windows, restart the dev server. It also holds the files it watches: deleting one from Windows fails with "Accès refusé" (or stays pending) until the dev server is stopped.

## Architecture

- **Routes** are declared explicitly in [app/routes.ts](app/routes.ts) (not file-based): `/` home, `/weekCharts` (loader only: redirects to `/weekCharts/:year/:week` for the current ISO week), `/charts` the season by week, `/renfo` the strength sessions. The header tabs are in [appLayout.tsx](app/components/layout/appLayout.tsx); there is no side navbar (only the mobile burger menu).
- **Season plan**: [app/data/saison-2027-complet.json](app/data/saison-2027-complet.json), exported from a planning chat and trimmed to what the site shows (no paces, no nutrition; strength sessions A, B, mixte). [app/utils/plan.ts](app/utils/plan.ts) reads it (`PLAN`, `RULES`, `planWeekFor`, `resolveSession`, and `weekSessions`, which places a week's Daniels session, long run and strength sessions on the days named in `weekly_template`). Tracking indicators are pure functions in [indicators.ts](app/utils/indicators.ts); [planProgress.ts](app/utils/planProgress.ts) computes them once per week (`weeklyProgress`), and the plan chart, the indicators table and the monotony chart all read that result. Thresholds come from the plan's `rules`, plus an optional `TSB_ORANGE_BELOW` in `.env`.
- **Week page** ([weekCharts.tsx](app/routes/weekCharts.tsx)): totals compared with the previous week and the 4-week average ([weekTotalsCard.tsx](app/components/plan/weekTotalsCard.tsx)), « Détail » ([weekDaysCard.tsx](app/components/plan/weekDaysCard.tsx): tiles for the plan's specific sessions from `weekSessions`, then the list of runs), and « État de forme » ([feelCard.tsx](app/components/plan/feelCard.tsx)). No per-run charts. Rule for every page: show only what isn't already shown elsewhere.
- **Data flow**: route `loader`s call fetch helpers in [app/utils/mongo.tsx](app/utils/mongo.tsx) (despite the name, plain `fetch` calls to `BACKEND_URL`). They all go through `fetchApi`, which throws on non-2xx with the backend's `detail`; weekly helpers take an optional `DateRange` (`from`/`to`). Each loader returns **one un-awaited promise** (a `Promise.all(...).then(...)` built in the loader, never in render, or `<Await>` suspends again on every re-render), consumed with `<Suspense>` + `<Await errorElement>` for streaming. Optional data (training load, which is a 409 when no heart-rate threshold is stored) goes through `orFallback` so only its part stays empty. The weekly training load is derived from `/trainingLoadByDay` with `weeklyLoad` ([weekSeries.ts](app/utils/weekSeries.ts)), the same way the backend's `/trainingLoad` computes it, so each page makes one load call.
- **API contract**: weekly arrays are aligned with `/index` (ISO Mondays). Empty weeks are `0` for sums and `null` for averages (`MetricValue = number | null` in [app/interfaces/index.ts](app/interfaces/index.ts)). Weeks are **ISO weeks**: use [app/utils/isoWeek.ts](app/utils/isoWeek.ts) (`toIsoWeek`, `isoWeekMonday`, `isoWeekRange`, `shiftIsoWeek`, `weekChartsPath`), never Jan-1-based week math. Dates are parsed and formatted in UTC.
- **Season**: `SEASON_START` in [app/utils/charts.tsx](app/utils/charts.tsx) is sent as `from` to the season page's weekly routes. The backend has no season concept.
- **Metric charts are config-driven**: `chartGroups()` in [app/utils/charts.tsx](app/utils/charts.tsx) is the single source of truth: one group per card (title, description, icon), each with `charts` (`kind` trend / zones) whose `metrics` give the backend `metric`, `aggregation`, an optional `scale` (e.g. seconds → hours) and a `format`. `aggregation` picks the route:
  - `"sum"` / `"avg"`: `/metricsSumByWeek` / `/metricsAvgByWeek`.
  - `"trainingLoad"` (`tss`, `ctl`, `atl`, `tsb`): the weekly load derived from the daily load.
  - `"computed"`: worked out on the page (weekly monotony from the daily load).

  These cards are on the season page only, after « Volume prévu et réalisé » and « Repères »: Volume, Forme et ressenti, Intensité. Its loader builds the requests with `metricsOf(aggregation)`. To add a metric, edit `chartGroups()` (read through `CHART_GROUPS`). **One rule for every chart**: one metric per chart; columns (`total()`) for a week's total, a line (`level()`) for a level or an average.
- **Rendering**: [charts.tsx](app/components/chart/charts.tsx) renders each group as a `ChartCard` with small multiples: `TrendChart` (one metric, one axis, value on the last point, tooltip on hover) and `ZoneChart` (100 % stacked, one-hue ramp validated with the dataviz skill). They share the look of [useChartBase.ts](app/components/chart/useChartBase.ts) (with `categoryAxis` and `clickableSeries`). It reads the color scheme with `useComputedColorScheme(..., { getInitialValueInEffect: false })` (`useColorScheme` from `@mantine/hooks` starts on "light" and flips after mount). Highcharts updates a chart in place on re-render and matches series by `id`: give every series an `id` and never use the series `index` option (array order is the drawing order), or an update scrambles linked series (it broke Volume prévu et réalisé). Never put two scales on one axis: use another small chart. Highcharts is wrapped in `ClientOnly` from `remix-utils` ([chart.tsx](app/components/chart/chart.tsx)) because it can't render during SSR.
- **UI/theme**: Mantine v8 is the main component library; [app/app-theme.tsx](app/app-theme.tsx) defines custom palettes (`primaryColor`, `chart1Color`…`chart5Color`) via `@mantine/colors-generator`. Charts pick shade 6 in light mode and 8 in dark mode. Shared formatters (dates, durations, meters, integers) are in [formatters.tsx](app/utils/formatters.tsx), day math in `isoWeek.ts` (`addDays`) and `weekSeries.ts`: don't redefine them locally. Tailwind v4 is also configured but used sparingly.
- Path alias `~/*` → `app/*`.
