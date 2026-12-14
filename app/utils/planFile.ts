// Turns the hand-written season files (app/data/saisons/*.yaml) into what the site reads.
import type {
  PlanWeek,
  RenfoFile,
  SeasonFile,
  SeasonFileSession,
  SeasonPlan,
  StrengthExercise,
  StrengthLibrary,
} from "~/interfaces";
import { addDays } from "./isoWeek";

function check(condition: unknown, where: string, message: string): asserts condition {
  if (!condition) throw new Error(`${where} : ${message}`);
}

// An empty « - » in YAML gives null.
const isObject = (value: unknown) => typeof value === "object" && value !== null;

const isDay = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * The strength sessions: block numbers come from `enchaine` (an exercise done during the previous one's rest).
 * @param raw The parsed app/data/renfo.yaml.
 * @param where The file name, for error messages.
 */
export function toStrengthLibrary(raw: RenfoFile | undefined, where: string): StrengthLibrary {
  check(!raw || !("variantes" in raw), where, "« variantes » n'existe plus : écrire chaque séance en entier");
  const sessions = Object.entries(raw?.seances ?? {}).map(([name, session]) => {
    const at = `${where}, renfo ${name}`;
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
    return { name, title: session.titre, duration: session.duree, warmup: session.echauffement, exercises };
  });
  return { sessions };
}

// The Daniels type is the session's first letter: « R · 8×200 m », « T + M · … », « R léger · … ».
const qualityType = (session: string) => /^([RITM])(?=[\s·+]|$)/.exec(session.trim())?.[1] ?? "";

/**
 * A season plan: week numbers and dates come from `debut`.
 * @param raw The parsed season file.
 * @param where The file name, for error messages.
 * @param renfo The strength sessions the weeks may use.
 * @throws When a field is missing, a strength session is unknown, the last week does not hold the race day, or a
 * file named like « 2027.yaml » has its race in another year.
 */
export function toSeasonPlan(raw: SeasonFile, where: string, renfo: StrengthLibrary): SeasonPlan {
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
  check(!("renfo" in raw), where, "« renfo » n'est plus dans une saison : les séances vont dans app/data/renfo.yaml");
  const names = renfo.sessions.map((session) => session.name);

  const weeks: PlanWeek[] = raw.phases
    .flatMap((phase) => phase.semaines)
    .map((week, i, all) => {
      const number = i + 1;
      const at = `${where}, S${number}`;
      check(isObject(week), at, "semaine vide");
      check(typeof week.heures === "number", at, "« heures » doit être un nombre");
      check(typeof week.dplus === "number", at, "« dplus » doit être un nombre");
      check(Array.isArray(week.seances), at, "« seances » doit être une liste");
      check(week.seances.every(isObject), at, "séance vide dans « seances »");
      const find = (type: string) => {
        const found = week.seances.filter((session) => session.type === type);
        check(found.length === 1, at, `« seances » doit avoir une séance « ${type} »`);
        return found[0];
      };
      const [quality, long] = [find("qualite"), find("longue")];
      check(quality.label, at, "la séance « qualite » doit avoir un label");
      // The race: the last week's long run, outside the training volume.
      const race = i === all.length - 1 ? long : undefined;
      for (const session of week.seances) {
        check(["qualite", "longue"].includes(session.type), at, `type de séance « ${session.type} » inconnu`);
        check(session.type === "qualite" || !session.renfo, at, "« renfo » ne va que sur la séance « qualite »");
        check(
          session === race || typeof session.heures === "number",
          at,
          `la séance « ${session.type} » doit avoir des « heures »`
        );
        check(session.heures === undefined || typeof session.heures === "number", at, "« heures » doit être un nombre");
        check(session.dplus === undefined || typeof session.dplus === "number", at, "« dplus » doit être un nombre");
        if (session.nutrition === undefined) continue;
        check(session.type === "longue", at, "« nutrition » ne va que sur la séance « longue »");
        check(typeof session.nutrition === "string", at, "« nutrition » doit être un texte, comme « 60 g/h »");
      }
      const strength = (list: string[] = []) => {
        check(Array.isArray(list), at, "« renfo » doit être une liste, comme [Base A, Base B]");
        for (const name of list) check(names.includes(name), at, `séance de renfo « ${name} » inconnue`);
        return list;
      };
      check(week.choc === undefined || typeof week.choc === "boolean", at, "« choc » doit être true ou false");
      const start = addDays(raw.debut, 7 * i);
      const planSession = ({ label, heures, dplus }: SeasonFileSession) => ({
        label: label ? String(label) : "",
        hours: heures ?? 0,
        dplus: dplus ?? 0,
      });
      return {
        year,
        week: number,
        start,
        end: addDays(start, 6),
        run_hours: week.heures,
        elevation_gain_m: week.dplus,
        quality_type: qualityType(String(quality.label)),
        quality: planSession(quality),
        long: planSession(long),
        long_nutrition: long.nutrition ?? null,
        quality_strength: strength(quality.renfo),
        strength: strength(week.renfo),
        shock: week.choc === true,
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
