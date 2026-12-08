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

- [ ] Vitest for the pure logic: `utils/plan.ts` (`planWeekFor`, `daysToRace`, `resolveSession`), `utils/indicators.ts`, `utils/weekSeries.ts`
- [ ] Rest days on the season table count a day without TSS as rest: a run without heart rate is missed. Use run start times instead (needs a per-day run count from the backend)
- [ ] `getMetricByActivity` arrays may misalign if a run lacks a metric (backend `$push`): check with a run without power
- [ ] Set `TSB_ORANGE_BELOW` in `.env` (and on Vercel) so freshness gets a color
- [ ] Read the plan directly from the Sheet instead of re-exporting the CSV
- [ ] MCP server to ask Claude « où j'en suis ? » with the real data
- [ ] Compare the number of runs with S-1 and the 4-week average (needs a weekly run count from the backend; km, hours, D+ and TSS are compared)

## Done
