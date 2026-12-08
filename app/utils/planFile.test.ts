import { describe, expect, it } from "vitest";
import type { RenfoFile, SeasonFile, SeasonFileWeek } from "~/interfaces";
import {
  resolveSession,
  sortPlans,
  strengthFamily,
  strengthVersion,
  toSeasonPlan,
  toStrengthLibrary,
} from "./planFile";

const renfoFile = (): RenfoFile => ({
  seances: {
    "A-1": {
      titre: "Séance A",
      duree: "≈ 50 min",
      exercices: [
        { nom: "Fente", series: "3×8" },
        { nom: "Step-down", series: "3×8", enchaine: true },
        { nom: "Pont", series: "3×12", repos: "60 s", consignes: ["Monte les hanches"] },
      ],
    },
    "mixte-1": { titre: "Mixte", duree: "≈ 30 min", exercices: [{ nom: "Gainage", series: "2×30 s" }] },
  },
  variantes: {
    A_legere: { base: "A-1", titre: "Séance A légère", series: 2 },
    A_debut: { base: "A-1", titre: "Début de A", blocs: [1] },
  },
});

const week = (fields: Partial<SeasonFileWeek> = {}): SeasonFileWeek => ({
  heures: 6,
  dplus: 1000,
  seances: [
    { type: "qualite", label: "R · 8×200 m" },
    { type: "longue", label: "2h" },
  ],
  renfo: ["A-1"],
  ...fields,
});

// Three weeks from Monday 2026-12-07; the race is on the last Sunday.
const seasonFile = (fields: Partial<SeasonFile> = {}): SeasonFile => ({
  nom: "Saison test",
  jour_j: "2026-12-27",
  debut: "2026-12-07",
  phases: [
    {
      nom: "Base",
      semaines: [
        week(),
        week({
          seances: [
            { type: "longue", label: "3h" },
            { type: "qualite", label: "Footing facile" },
          ],
          renfo: ["mixte-1"],
        }),
      ],
    },
    { nom: "Affûtage", semaines: [week({ renfo: undefined, choc: true })] },
  ],
  renfo: renfoFile(),
  ...fields,
});

const oneWeek = (fields: Partial<SeasonFileWeek>) =>
  seasonFile({ phases: [{ nom: "Base", semaines: [week(fields)] }], jour_j: "2026-12-13" });
const parse = (file: SeasonFile) => toSeasonPlan(file, "test.yaml");
const library = toStrengthLibrary(renfoFile(), "test.yaml");

describe("toStrengthLibrary", () => {
  it("whenToStrengthLibrary_thenChainedExercisesShareTheBlockBefore", () => {
    // Given
    const file = renfoFile();

    // When
    const exercises = toStrengthLibrary(file, "test.yaml").sessions[0].exercises;

    // Then
    expect(exercises.map((exercise) => [exercise.block, exercise.superset_with_previous])).toEqual([
      [1, false],
      [1, true],
      [2, false],
    ]);
    expect(exercises[2]).toMatchObject({ name: "Pont", sets: "3×12", rest: "60 s", how: ["Monte les hanches"] });
  });

  it("whenToStrengthLibrary_thenUnknownVariantBaseThrows", () => {
    // Given
    const file = renfoFile();
    file.variantes = { B_haut: { base: "B-1", titre: "B haut" } };

    // When
    const run = () => toStrengthLibrary(file, "test.yaml");

    // Then
    expect(run).toThrow("séance de base « B-1 » inconnue");
  });

  it("whenToStrengthLibrary_thenEmptyExerciseThrows", () => {
    // Given
    const file = renfoFile();
    file.seances["A-1"].exercices.push(null as unknown as RenfoFile["seances"][string]["exercices"][number]);

    // When
    const run = () => toStrengthLibrary(file, "test.yaml");

    // Then
    expect(run).toThrow("test.yaml, renfo A-1, exercice n°4");
  });

  it("whenToStrengthLibrary_thenNoRenfoGivesNoSession", () => {
    // Given
    const file = undefined;

    // When
    const result = toStrengthLibrary(file, "test.yaml");

    // Then
    expect(result).toEqual({ sessions: [], variants: {} });
  });
});

describe("strengthVersion", () => {
  it("whenStrengthVersion_thenNumberAfterTheDashOrTheVariantBase", () => {
    // Given
    const ids = ["A-1", "A_legere", "gainage"];

    // When
    const versions = ids.map((id) => strengthVersion(library, id));

    // Then
    expect(versions).toEqual([1, 1, null]);
  });
});

describe("strengthFamily", () => {
  it("whenStrengthFamily_thenIdWithoutVersion", () => {
    // Given
    const ids = ["A-1", "A_legere", "mixte-1"];

    // When
    const families = ids.map((id) => strengthFamily(library, id));

    // Then
    expect(families).toEqual(["A", "A", "mixte"]);
  });
});

describe("resolveSession", () => {
  it("whenResolveSession_thenSetsVariantChangesTheSets", () => {
    // Given
    const id = "A_legere";

    // When
    const session = resolveSession(library, id);

    // Then
    expect(session?.title).toBe("Séance A légère");
    expect(session?.exercises.map((exercise) => exercise.sets)).toEqual(["2×8", "2×8", "2×12"]);
  });

  it("whenResolveSession_thenBlocksVariantKeepsItsBlocks", () => {
    // Given
    const id = "A_debut";

    // When
    const session = resolveSession(library, id);

    // Then
    expect(session?.exercises.map((exercise) => exercise.name)).toEqual(["Fente", "Step-down"]);
  });
});

describe("toSeasonPlan", () => {
  it("whenToSeasonPlan_thenWeeksAndDatesComeFromTheStart", () => {
    // Given
    const file = seasonFile();

    // When
    const plan = parse(file);

    // Then
    expect(plan.weeks.map((entry) => [entry.week, entry.start, entry.end])).toEqual([
      [1, "2026-12-07", "2026-12-13"],
      [2, "2026-12-14", "2026-12-20"],
      [3, "2026-12-21", "2026-12-27"],
    ]);
    expect(plan).toMatchObject({ year: 2026, raceDay: "2026-12-27", start: "2026-12-07", end: "2026-12-27" });
    expect(plan.phases).toEqual([
      { name: "Base", weeks: 2 },
      { name: "Affûtage", weeks: 1 },
    ]);
  });

  it("whenToSeasonPlan_thenSessionsAreReadByType", () => {
    // Given
    const file = seasonFile();

    // When
    const second = parse(file).weeks[1];

    // Then
    expect([second.quality_session, second.long_description]).toEqual(["Footing facile", "3h"]);
  });

  it("whenToSeasonPlan_thenQualityTypeIsTheFirstLetter", () => {
    // Given
    const labels = ["R · 8×200 m", "T + M · 2×2 km", "R léger · 8×200 m", "Footing facile", "Test 10 km"];

    // When
    const types = labels.map(
      (label) =>
        parse(
          oneWeek({
            seances: [
              { type: "qualite", label },
              { type: "longue", label: "2h" },
            ],
          })
        ).weeks[0].quality_type
    );

    // Then
    expect(types).toEqual(["R", "T", "R", "", ""]);
  });

  it("whenToSeasonPlan_thenStrengthAndChocAreKept", () => {
    // Given
    const file = seasonFile();

    // When
    const weeks = parse(file).weeks;

    // Then
    expect(weeks.map((entry) => entry.strength)).toEqual([["A-1"], ["mixte-1"], []]);
    expect(weeks.map((entry) => entry.exceptional)).toEqual([false, false, true]);
  });

  it("whenToSeasonPlan_thenRaceOutsideTheLastWeekThrows", () => {
    // Given
    const file = seasonFile({ jour_j: "2027-01-03" });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("une semaine manque ou est en trop");
  });

  it("whenToSeasonPlan_thenStartOtherThanMondayThrows", () => {
    // Given
    const file = seasonFile({ debut: "2026-12-08" });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("n'est pas un lundi");
  });

  it("whenToSeasonPlan_thenUnknownStrengthSessionThrows", () => {
    // Given
    const file = oneWeek({ renfo: ["A-1", "A-2"] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : séance de renfo « A-2 » inconnue");
  });

  it("whenToSeasonPlan_thenMissingLongRunThrows", () => {
    // Given
    const file = oneWeek({ seances: [{ type: "qualite", label: "R · 8×200 m" }] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("une séance « longue » avec un label");
  });

  it("whenToSeasonPlan_thenUnknownSessionTypeThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R" },
        { type: "longue", label: "2h" },
        { type: "footing" as "longue", label: "1h" },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("type de séance « footing » inconnu");
  });

  it("whenToSeasonPlan_thenPhaseWithoutWeeksThrows", () => {
    // Given
    const file = seasonFile({ phases: [{ nom: "Base" } as SeasonFile["phases"][number]] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, phase n°1 : « nom » et « semaines »");
  });

  it("whenToSeasonPlan_thenEmptyWeekThrows", () => {
    // Given
    const file = seasonFile({ phases: [{ nom: "Base", semaines: [week(), null as unknown as SeasonFileWeek] }] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S2 : semaine vide");
  });

  it("whenToSeasonPlan_thenFileNamedForAnotherYearThrows", () => {
    // Given
    const file = seasonFile();

    // When
    const run = () => toSeasonPlan(file, "2027.yaml");

    // Then
    expect(run).toThrow("jour_j (2026-12-27) n'est pas en 2027");
  });

  it("whenToSeasonPlan_thenMissingFieldThrows", () => {
    // Given
    const file = oneWeek({ heures: undefined });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("« heures » doit être un nombre");
  });
});

describe("sortPlans", () => {
  it("whenSortPlans_thenSortedByRaceDay", () => {
    // Given
    const first = parse(seasonFile());
    const second = parse(seasonFile({ debut: "2027-12-06", jour_j: "2027-12-26" }));

    // When
    const plans = sortPlans([second, first]);

    // Then
    expect(plans.map((plan) => plan.year)).toEqual([2026, 2027]);
  });

  it("whenSortPlans_thenOverlappingPlansThrow", () => {
    // Given
    const first = parse(seasonFile());
    const second = parse(
      seasonFile({
        debut: "2026-12-21",
        jour_j: "2027-01-10",
        phases: [{ nom: "Base", semaines: [week(), week(), week()] }],
      })
    );

    // When
    const run = () => sortPlans([first, second]);

    // Then
    expect(run).toThrow("commence (2026-12-21) avant la fin de 2026");
  });
});
