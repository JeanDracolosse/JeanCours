// Turns the hand-written season files (app/data/saisons/*.yaml) into what the site reads.
import type { PlanWeek, RenfoFile, SeasonFile, SeasonPlan, StrengthExercise, StrengthLibrary } from "~/interfaces";
import { addDays } from "./isoWeek";

function check(condition: unknown, where: string, message: string): asserts condition {
  if (!condition) throw new Error(`${where} : ${message}`);
}

// An empty « - » in YAML gives null.
const isObject = (value: unknown) => typeof value === "object" && value !== null;

const isDay = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * A season's strength sessions: block numbers come from `enchaine` (an exercise done during the previous one's rest).
 * @param raw The season file's `renfo` section.
 * @param where The file name, for error messages.
 */
export function toStrengthLibrary(raw: RenfoFile | undefined, where: string): StrengthLibrary {
  check(!raw?.variantes || isObject(raw.seances), where, "« renfo » a des « variantes » mais pas de « seances »");
  const sessions = Object.entries(raw?.seances ?? {}).map(([id, session]) => {
    const at = `${where}, renfo ${id}`;
    check(
      isObject(session) && session.titre && session.duree && Array.isArray(session.exercices),
      at,
      "« titre », « duree » et « exercices » (une liste) sont obligatoires"
    );
    let block = 0;
    const exercises = session.exercices.map((exercise, i): StrengthExercise => {
      check(
        isObject(exercise) && exercise.nom && exercise.series,
        `${at}, exercice n°${i + 1}`,
        "« nom » et « series » sont obligatoires"
      );
      const superset = Boolean(exercise.enchaine) && i > 0;
      if (!superset) block++;
      return {
        block,
        superset_with_previous: superset,
        name: exercise.nom,
        sets: String(exercise.series),
        tempo: exercise.tempo ?? null,
        rest: exercise.repos ?? null,
        load: exercise.charge ?? null,
        how: exercise.consignes ?? [],
        progression: exercise.progression ?? null,
      };
    });
    return { id, title: session.titre, duration: session.duree, warmup: session.echauffement, exercises };
  });
  const variants = Object.fromEntries(
    Object.entries(raw?.variantes ?? {}).map(([id, variant]) => {
      check(isObject(variant), `${where}, variante ${id}`, "« base » et « titre » sont obligatoires");
      check(raw?.seances[variant.base], `${where}, variante ${id}`, `séance de base « ${variant.base} » inconnue`);
      return [id, { base: variant.base, label: variant.titre, blocks: variant.blocs, sets: variant.series }];
    })
  );
  return { sessions, variants };
}

// The Daniels type is the session's first letter: « R · 8×200 m », « T + M · … », « R léger · … ».
const qualityType = (session: string) => /^([RITM])(?=[\s·+]|$)/.exec(session.trim())?.[1] ?? "";

/**
 * A season plan: week numbers and dates come from `debut`.
 * @param raw The parsed season file.
 * @param where The file name, for error messages.
 * @throws When a field is missing, a strength session is unknown, the last week does not hold the race day, or a
 * file named like « 2027.yaml » has its race in another year.
 */
export function toSeasonPlan(raw: SeasonFile, where: string): SeasonPlan {
  check(raw?.nom && Array.isArray(raw.phases) && raw.phases.length, where, "« nom » et « phases » sont obligatoires");
  check(isDay(raw.jour_j), where, "« jour_j » doit être une date AAAA-MM-JJ");
  check(isDay(raw.debut), where, "« debut » doit être une date AAAA-MM-JJ");
  check(new Date(`${raw.debut}T00:00:00Z`).getUTCDay() === 1, where, `« debut » (${raw.debut}) n'est pas un lundi`);
  const year = Number(raw.jour_j.slice(0, 4));
  const fileYear = /^(\d{4})\.yaml$/.exec(where)?.[1];
  check(!fileYear || Number(fileYear) === year, where, `jour_j (${raw.jour_j}) n'est pas en ${fileYear}`);
  raw.phases.forEach((phase, i) =>
    check(
      isObject(phase) && phase.nom && Array.isArray(phase.semaines) && phase.semaines.length,
      `${where}, phase n°${i + 1}`,
      "« nom » et « semaines » (une liste non vide) sont obligatoires"
    )
  );
  const renfo = toStrengthLibrary(raw.renfo, where);
  const sessionIds = [...renfo.sessions.map((session) => session.id), ...Object.keys(renfo.variants)];

  const weeks: PlanWeek[] = raw.phases
    .flatMap((phase) => phase.semaines)
    .map((week, i) => {
      const number = i + 1;
      const at = `${where}, S${number}`;
      check(isObject(week), at, "semaine vide");
      check(typeof week.heures === "number", at, "« heures » doit être un nombre");
      check(typeof week.dplus === "number", at, "« dplus » doit être un nombre");
      check(Array.isArray(week.seances), at, "« seances » doit être une liste");
      check(week.seances.every(isObject), at, "séance vide dans « seances »");
      const label = (type: string) => {
        const found = week.seances.filter((session) => session.type === type);
        check(found.length === 1 && found[0].label, at, `« seances » doit avoir une séance « ${type} » avec un label`);
        return String(found[0].label);
      };
      for (const session of week.seances)
        check(["qualite", "longue"].includes(session.type), at, `type de séance « ${session.type} » inconnu`);
      const strength = week.renfo ?? [];
      check(Array.isArray(strength), at, "« renfo » doit être une liste, comme [A-1, B-1]");
      for (const id of strength) check(sessionIds.includes(id), at, `séance de renfo « ${id} » inconnue`);
      const start = addDays(raw.debut, 7 * i);
      const quality = label("qualite");
      return {
        year,
        week: number,
        start,
        end: addDays(start, 6),
        run_hours: week.heures,
        elevation_gain_m: week.dplus,
        quality_type: qualityType(quality),
        quality_session: quality,
        long_description: label("longue"),
        strength,
        exceptional: week.choc === true,
      };
    });
  const last = weeks[weeks.length - 1];
  check(
    last.start <= raw.jour_j && raw.jour_j <= last.end,
    where,
    `jour_j (${raw.jour_j}) n'est pas dans la dernière semaine (S${last.week}, ${last.start} → ${last.end}) : une semaine manque ou est en trop`
  );
  return {
    year,
    name: raw.nom,
    raceDay: raw.jour_j,
    start: weeks[0].start,
    end: last.end,
    phases: raw.phases.map((phase) => ({ name: phase.nom, weeks: phase.semaines.length })),
    renfo,
    weeks,
  };
}

/**
 * The plans sorted by race day.
 * @throws When two plans share a race year or overlap.
 */
export function sortPlans(plans: SeasonPlan[]): SeasonPlan[] {
  const sorted = [...plans].sort((a, b) => a.raceDay.localeCompare(b.raceDay));
  sorted.slice(1).forEach((plan, i) => {
    const before = sorted[i];
    check(plan.year !== before.year, `Saison ${plan.year}`, "deux plans ont la même année de course");
    check(plan.start > before.end, `Saison ${plan.year}`, `commence (${plan.start}) avant la fin de ${before.year}`);
  });
  return sorted;
}

/**
 * A strength session's version: « A-2 » → 2; a variant has its base's.
 * @returns null without a version number.
 */
export function strengthVersion(library: StrengthLibrary, id: string): number | null {
  const base = library.variants[id]?.base ?? id;
  const match = /-(\d+)$/.exec(base);
  return match ? Number(match[1]) : null;
}

/**
 * A strength session without its version: « A-2 » → « A », « B_haut » → « B ».
 */
export function strengthFamily(library: StrengthLibrary, id: string): string {
  return (library.variants[id]?.base ?? id).replace(/-\d+$/, "");
}

export type ResolvedSession = {
  id: string;
  title: string;
  duration: string;
  exercises: StrengthExercise[];
};

/**
 * A strength session, variants included (B_haut keeps some blocks, A_legere has fewer sets).
 * @param library The season's strength sessions.
 * @param id Session or variant id, as in a week's `strength`.
 */
export function resolveSession(library: StrengthLibrary, id: string): ResolvedSession | undefined {
  const variant = library.variants[id];
  const session = library.sessions.find((entry) => entry.id === (variant ? variant.base : id));
  if (!session) return undefined;
  let exercises = session.exercises;
  if (variant?.blocks) exercises = exercises.filter((exercise) => variant.blocks?.includes(exercise.block ?? -1));
  // "3×8/jambe" with a 2-set variant becomes "2×8/jambe".
  const sets = variant?.sets;
  if (sets)
    exercises = exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.replace(/^\d+(?=×)/, String(sets)) }));
  return { id, title: variant?.label ?? session.title, duration: session.duration, exercises };
}
