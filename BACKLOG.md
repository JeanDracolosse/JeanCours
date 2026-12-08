# Backlog

One topic at a time. Move an item to Done when it's committed.

## Next: usage interview (2026-12-07), done, not committed yet

The site is used on a computer, for analysis and for the Sunday review. Theme follows the device.

- [x] **Week page, day by day**: table Monday → Sunday. Planned (week template + the week's Daniels session, long run, A/B/mixte strength) next to what was done (every run: duration, km, D+). Strength: only the big sessions (A, B, mixte), never Myrtl, core, morning push-ups or Lunge Matrix.
- [x] **Week template back in the JSON** (`weekly_template`), trimmed to the big sessions. From the original export: lun repos · mar Daniels + séance A · mer midi · jeu séance B ou midi · ven midi ou repos · sam repos (séance B possible) · dim longue · back-to-back sam + dim, repos ven + lun.
- [x] **Compare weeks**: each week total (km, hours, D+, TSS, runs) with its gap to the previous week and to the 4-week average.
- [x] **Remove the per-run charts** on the week page (Volume, Zones, Allure per run): the day-by-day table replaces them.
- [x] **Remove the power zones** (keep HR zones on the season page).
- [x] **Rename** « Comment je me sens » → « État de forme ».
- [x] Dark mode check (theme stays automatic).

## Plan de saison

- [ ] Backend: one weekly route with the longest run and the days with a run, to replace the per-week `/metricsByActivity` calls (~10 on the week page, one per week on the season page)
- [ ] « Blessure » mark on the season without a plan (in the design canvas): needs a source (no injury data today), so left out
- [ ] Remove the `highcharts`, `highcharts-react-official` and `remix-utils` dependencies: no chart uses them since the week and season redesign
- [ ] Add the alert variables of `.env.example` on Vercel
- [ ] Monday effect: an unfinished week's CTL change can be negative early on and count toward « Baisse de forme »
- [ ] More Vitest: `utils/plan.ts` (`planWeekFor`, `daysToRace`, `resolveSession`), `utils/season.ts`, `buildWeekFacts`
- [ ] `getMetricByActivity` arrays may misalign if a run lacks a metric (backend `$push`): check with a run without power
- [ ] Read the plan directly from the Sheet instead of re-exporting the CSV
- [ ] MCP server to ask Claude « où j'en suis ? » with the real data
- [ ] Compare the number of runs with S-1 and the 4-week average (needs a weekly run count from the backend; km, hours, D+ and TSS are compared)

## Done
