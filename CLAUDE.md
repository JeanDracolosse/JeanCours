# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A React Router v7 (framework mode, SSR) training dashboard: a season plan against what was done, and load alerts for every week. UI text is in **French**. There is no database access here: all data comes from a separate backend API whose base URL is `BACKEND_URL` (set in `.env`, read server-side via `process.env`). Deployed on Vercel (`vercelPreset()` in [react-router.config.ts](react-router.config.ts)); a Dockerfile also exists.

The backend is a FastAPI app: Swagger at https://jean-cours-backend.vercel.app/docs (spec at `/openapi.json`), source in the sibling repo `../jean-cours-backend`, whose own CLAUDE.md describes the API contract.

## Commands

`node_modules` is installed for Linux, so on this Windows machine run npm scripts through WSL, e.g. `wsl -e bash -lc "cd /mnt/j/Projets/Javascript/jean-cours && npm run typecheck"`. From PowerShell, nested quotes break: put multi-step commands in a script file and run `wsl -e bash <script>`.

- `npm run dev` — dev server with HMR at http://localhost:5173
- `npm run build` / `npm run start` — production build and serve `build/server/index.js`
- `npm run typecheck` — runs `react-router typegen` then `tsc` (route types in `./+types/*` are generated into `.react-router/`; rerun typegen after adding/changing routes)
- `npm run lint` — `eslint app --fix` (modifies files; `npx eslint app` only checks). typescript-eslint + react + prettier plugin
- `npm run format` — prettier (120 char width, LF line endings, trailing commas es5)

- `npm test` — Vitest (`vitest run`), config in [vitest.config.ts](vitest.config.ts) (separate from `vite.config.ts`: the React Router plugin can't run under Vitest). Tests sit next to the code as `app/**/*.test.ts`, named `whenMethodName_thenWhatItDoes` with `// Given`, `// When`, `// Then`, and never call the backend.

Known noise when checking:
- `tsc` and `eslint` are clean. In JSX text, write French apostrophes as `’` (or `&apos;`): a plain `'` fails `react/no-unescaped-entities`.
- `core.autocrlf=true` makes the working copy CRLF, so prettier (`endOfLine: lf`) reports `Delete ␍` on every line. The repo stores LF; commits are fine.
- WSL 1: a dev server running in WSL keeps old file contents open. If WSL sees a stale file after an edit from Windows, restart the dev server. It also holds the files it watches: deleting one from Windows fails with "Accès refusé" (or stays pending) until the dev server is stopped.

## Architecture

- **Routes** are declared explicitly in [app/routes.ts](app/routes.ts) (not file-based): `/` home, `/weekCharts` (loader only: redirects to `/weekCharts/:year/:week` for the current ISO week), `/charts/:year?` the season (current season without a year), `/renfo` the strength sessions. The header tabs are in [appLayout.tsx](app/components/layout/appLayout.tsx); there is no side navbar (only the mobile burger menu).
- **Page principles** (from the design canvas): visual first, almost no text (only short section labels in small capitals: SÉANCES, ALERTES, TOTAL, SEMAINES), cards everywhere, nothing to tick (the site can't know whether a session was done), sessions attached to no day, no week types shown. Outside the plan, show nothing that comes from it: no empty block, no « hors plan ».
- **Season plan**: [app/data/saison-2027-complet.json](app/data/saison-2027-complet.json), exported from a planning chat and trimmed to what the site shows (no paces, no nutrition; strength sessions A, B, mixte). [app/utils/plan.ts](app/utils/plan.ts) reads it (`PLAN`, `planWeekFor`, `isExceptionalWeek`, `resolveSession`). [sessions.ts](app/utils/sessions.ts) turns a week into blocks (`weekBlocks`: Daniels + séance A, séance B, long run, easy runs left from `remainingFooting`) with short texts. [season.ts](app/utils/season.ts): the plan's season is its race year; other years are calendar ISO years cut before the plan starts.
- **Alerts** ([alerts.ts](app/utils/alerts.ts), pure and tested): `buildWeekFacts` turns the backend data into one `WeekFacts` per week, `alertsByWeek` gives every week its 10 alerts (Charge, Fatigue, Semaine) and light-week flag in one pass, `weekStatus` OK / Vigilance / Stop. One reference everywhere: the 4 weeks before. Light weeks come from the data (25 % under that average), not from the plan's week types. Shock weeks (`exceptional_weeks`) never show orange. TSB is CTL − ATL of the week's last day (the backend's `tsb` is the day before's). Thresholds: `readThresholds(process.env)`, defaults in code, list in [.env.example](.env.example); add new ones on Vercel too. `ALERT_DEFS` and `gaugeMarks` give each alert's gauge scale, threshold labels and what it is compared to (« vs moy. 4 sem. »).
- **Week page** ([weekCharts.tsx](app/routes/weekCharts.tsx)): header with status pill, SÉANCES and totals (plan weeks only), ALERTES (big tinted cards with a 6-week strip, small cards by group). Components in [app/components/dashboard/](app/components/dashboard/), the generic `Gauge` in [gauge.tsx](app/components/dashboard/gauge.tsx).
- **Season page** ([seasonCharts.tsx](app/routes/seasonCharts.tsx)): TOTAL, SEMAINES ([seasonWeeks.tsx](app/components/dashboard/seasonWeeks.tsx), plain Mantine so bars, alert cells and labels share columns), ALERTES. Without a plan: totals and weekly average, done bars, light-week marks.
- **Data flow**: route `loader`s call fetch helpers in [app/utils/mongo.tsx](app/utils/mongo.tsx) (despite the name, plain `fetch` calls to `BACKEND_URL`). They all go through `fetchApi`, which throws on non-2xx with the backend's `detail`; weekly helpers take an optional `DateRange` (`from`/`to`). The week and season loaders both get their weeks from `getWeekFacts(span, runMondays, today)`. Each loader returns **one un-awaited promise** (`getWeekFacts(...).then(...)` built in the loader, never in render, or `<Await>` suspends again on every re-render), consumed with `Deferred` ([page.tsx](app/components/dashboard/page.tsx): `<Suspense>` + `<Await>`) for streaming; the alerts are computed in that promise, on the server. Optional data goes through `orFallback` so only its part stays empty: the daily load (a 409 when no heart-rate threshold is stored) and each week's runs. The longest run and run start times (rest days) only come week by week from `/metricsByActivity`, so the week page makes ~10 such calls and the season page one per week, in parallel.
- **API contract**: weekly arrays are aligned with `/index` (ISO Mondays). Empty weeks are `0` for sums and `null` for averages (`MetricValue = number | null` in [app/interfaces/index.ts](app/interfaces/index.ts)). Weeks are **ISO weeks**: use [app/utils/isoWeek.ts](app/utils/isoWeek.ts) (`toIsoWeek`, `isoWeekMonday`, `isoWeekRange`, `shiftIsoWeek`, `weekChartsPath`), never Jan-1-based week math. Dates are parsed and formatted in UTC. The backend has no season concept.
- **UI/theme**: Mantine v8 is the main component library. [app/app-theme.tsx](app/app-theme.tsx) defines the design canvas colors as `--jc-*` CSS variables for light and dark (`cssVariablesResolver`): accent, gauge zones, status pills, alert cells, tinted cards, session tags. Use them instead of hex values. Shared formatters (dates, hours as « 2 h 45 », meters) are in [formatters.tsx](app/utils/formatters.tsx), day math in `isoWeek.ts` (`addDays`) and `weekSeries.ts`: don't redefine them locally. Tailwind v4 is also configured but used sparingly.
- Path alias `~/*` → `app/*`.
