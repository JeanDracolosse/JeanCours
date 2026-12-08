# Backlog

One topic at a time. Move an item to Done when it's committed.

The site is used on a computer, for analysis and for the Sunday review. Theme follows the device.

## Plan de saison

- [ ] Backend: one weekly route with the longest run and the days with a run, to replace the per-week `/metricsByActivity` calls (~10 on the week page, one per week on the season page)
- [ ] « Blessure » mark on the season without a plan (in the design canvas): needs a source (no injury data today), so left out
- [ ] Add the alert variables of `.env.example` on Vercel
- [ ] Monday effect: an unfinished week's CTL change can be negative early on and count toward « Baisse de forme »
- [ ] More Vitest: `utils/plan.ts` (`planWeekFor`, `daysToRace`, `resolveSession`), `utils/season.ts`, `buildWeekFacts`
- [ ] `getMetricByActivity` arrays may misalign if a run lacks a metric (backend `$push`): check with a run without power
- [ ] Read the plan directly from the Sheet instead of re-exporting the CSV
- [ ] MCP server to ask Claude « où j'en suis ? » with the real data
- [ ] Check the rest days of the week of 16 Feb 2026: the real data gives 1 day without a run (orange) and monotony 2.16 (orange), while the design brief expected no alert

## Ideas: visual, data only, no advice

Ideas only, nothing decided. Each one keeps the rule: show only what isn't shown elsewhere.

Week page
- [ ] Hover on a gauge: the two numbers behind it (e.g. « 11 h 30 · moyenne 7 h 54 », « CTL 52,4 → 58,4 »), as a tooltip, never as text on the page
- [ ] Keyboard ← / → to change week (and season)
- [ ] Skeleton cards while the alerts load, shaped like the real cards, instead of the spinner
- [ ] Footing card for weeks whose long run has no duration (défi, 30 km, marathon): estimate it from the plan's hours alone, or hide it as today
- [ ] A small « J-n » countdown chip that turns accent on race week

Season page
- [ ] Switch hours ↔ D+ on the weeks chart (same columns, same cells)
- [ ] Current phase highlighted in the phases row
- [ ] A thin line of CTL under the weeks chart, on the same columns (one metric, its own axis)
- [ ] Count of weeks per status (OK, Vigilance, Stop) next to the ALERTES label, as three small pills
- [ ] Which alert fires most often this season, as cells per alert (10 rows × weeks), the same cells as the weeks chart

Speed and robustness
- [ ] Cache the loaders of finished weeks and past seasons (`Cache-Control` / `s-maxage` on Vercel): their data no longer changes
- [ ] Prefetch the previous and next week on hover of the arrows (`<Link prefetch="intent">`)
- [ ] `buildWeekFacts` test with a fake daily load, and a test for the alert strip (6 weeks)

## Done

- [x] Week and season redesign from the design canvas: session blocks, totals, next week, 10 load alerts with gauges, season weeks chart, upcoming big sessions, weeks in alert. Replaced the usage-interview items (day-by-day table, comparisons with S-1 and the 4-week average, État de forme)
- [x] Removed « Semaine prochaine » (week) and « À venir » (season); alerts compared to past weeks say to what; Renfo without intro, knee and shin warnings, duration and « quand », shorter progressions, dashboard cards; `gaugeMarks` from `ALERT_DEFS`, shared `PageHeader` / `Deferred` / `redFirst` / `planLine`
