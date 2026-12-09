# Jean Cours

Training dashboard: the season plan against what was done, and the load alerts of every week. React Router v7 (SSR), Mantine and `@mantine/charts`, deployed on Vercel.

The front only displays. Every metric, alert level, threshold and formatted value comes from the backend's two routes, `/dashboard/week` and `/dashboard/season` ([jean-cours-backend](https://jean-cours-backend.vercel.app/docs)). The season plans are hand-written YAML files in [app/data/](app/data/README.md).

## Pages

- **Semaine** (`/weekCharts/:year/:week`): the active alerts, the plan's sessions with a « Reste » card, then one card per metric with its graph.
- **Saison** (`/charts/:year?`): the active alerts of the current week, the plan totals, planned vs. done hours per week, then the metric cards with one value per week.
- **Renfo** (`/renfo`): the strength sessions.

## Getting started

```bash
cp .env.example .env   # BACKEND_URL
npm install
npm run dev            # http://localhost:5173
```

`npm test` (Vitest, no backend call), `npm run typecheck`, `npm run lint`, `npm run build`. The build first checks the season files.

## Deployment

Vercel builds `main` (`vercelPreset()` in `react-router.config.ts`). The only environment variable is `BACKEND_URL`; the alert thresholds are set on the backend.
