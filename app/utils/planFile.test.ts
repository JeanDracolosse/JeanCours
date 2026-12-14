import { describe, expect, it } from "vitest";
import type { RenfoFile, SeasonFile, SeasonFileWeek } from "~/interfaces";
import { sortPlans, toSeasonPlan, toStrengthLibrary } from "./planFile";

const renfoFile = (): RenfoFile => ({
  seances: {
    "Base A": {
      titre: "Séance A",
      duree: "≈ 50 min",
      exercices: [
        { nom: "Fente", series: "3×8" },
        { nom: "Step-down", series: "3×8", enchaine: true },
        { nom: "Pont", series: "3×12", repos: "60 s", consignes: ["Monte les hanches"] },
      ],
    },
    "Base B": { titre: "Séance B", duree: "≈ 30 min", exercices: [{ nom: "Gainage", series: "2×30 s" }] },
  },
});

const week = (fields: Partial<SeasonFileWeek> = {}): SeasonFileWeek => ({
  heures: 6,
  dplus: 1000,
  seances: [
    { type: "qualite", label: "R · 8×200 m", heures: 1 },
    { type: "longue", label: "2h", heures: 2 },
  ],
  renfo: ["Base A"],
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
            { type: "longue", label: "3h", heures: 3 },
            { type: "qualite", label: "Footing facile", heures: 1 },
          ],
          renfo: ["Base B"],
        }),
      ],
    },
    { nom: "Affûtage", semaines: [week({ renfo: undefined })] },
  ],
  ...fields,
});

const oneWeek = (fields: Partial<SeasonFileWeek>) =>
  seasonFile({ phases: [{ nom: "Base", semaines: [week(fields)] }], jour_j: "2026-12-13" });
const library = toStrengthLibrary(renfoFile(), "renfo.yaml");
const parse = (file: SeasonFile) => toSeasonPlan(file, "test.yaml", library);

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

  it("whenToStrengthLibrary_thenVariantsThrow", () => {
    // Given
    const file = { ...renfoFile(), variantes: { B_haut: { base: "Base B" } } };

    // When
    const run = () => toStrengthLibrary(file, "test.yaml");

    // Then
    expect(run).toThrow("« variantes » n'existe plus");
  });

  it("whenToStrengthLibrary_thenEmptyExerciseThrows", () => {
    // Given
    const file = renfoFile();
    file.seances["Base A"].exercices.push(null as unknown as RenfoFile["seances"][string]["exercices"][number]);

    // When
    const run = () => toStrengthLibrary(file, "test.yaml");

    // Then
    expect(run).toThrow("test.yaml, renfo Base A, exercice n°4");
  });

  it("whenToStrengthLibrary_thenNoRenfoGivesNoSession", () => {
    // Given
    const file = undefined;

    // When
    const result = toStrengthLibrary(file, "test.yaml");

    // Then
    expect(result).toEqual({ sessions: [] });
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
    expect([second.quality.label, second.long.label]).toEqual(["Footing facile", "3h"]);
  });

  it("whenToSeasonPlan_thenMissingDplusIsZero", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m", heures: 1 },
        { type: "longue", heures: 2.25, dplus: 700 },
      ],
    });

    // When
    const week = parse(file).weeks[0];

    // Then
    expect([week.quality, week.long]).toEqual([
      { label: "R · 8×200 m", hours: 1, dplus: 0 },
      { label: "", hours: 2.25, dplus: 700 },
    ]);
  });

  it("whenToSeasonPlan_thenSessionWithoutHoursThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m" },
        { type: "longue", label: "2h", heures: 2 },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : la séance « qualite » doit avoir des « heures »");
  });

  it("whenToSeasonPlan_thenRaceNeedsNoHours", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "Footing facile", heures: 1 },
        { type: "longue", label: "Jour J" },
      ],
    });

    // When
    const race = parse(file).weeks[0].long;

    // Then
    expect(race).toEqual({ label: "Jour J", hours: 0, dplus: 0 });
  });

  it("whenToSeasonPlan_thenLongRunWithoutHoursBeforeTheRaceThrows", () => {
    // Given
    const file = seasonFile({
      phases: [
        {
          nom: "Base",
          semaines: [week({ seances: [week().seances[0], { type: "longue", label: "3h" }] }), week(), week()],
        },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : la séance « longue » doit avoir des « heures »");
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
              { type: "qualite", label, heures: 1 },
              { type: "longue", label: "2h", heures: 2 },
            ],
          })
        ).weeks[0].quality_type
    );

    // Then
    expect(types).toEqual(["R", "T", "R", "", ""]);
  });

  it("whenToSeasonPlan_thenStrengthIsKept", () => {
    // Given
    const file = seasonFile();

    // When
    const weeks = parse(file).weeks;

    // Then
    expect(weeks.map((entry) => entry.strength)).toEqual([["Base A"], ["Base B"], []]);
  });

  it("whenToSeasonPlan_thenStrengthUnderTheQualitySessionGoesWithIt", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m", heures: 1, renfo: ["Base A"] },
        { type: "longue", label: "2h", heures: 2 },
      ],
      renfo: ["Base B"],
    });

    // When
    const week = parse(file).weeks[0];

    // Then
    expect([week.quality_strength, week.strength]).toEqual([["Base A"], ["Base B"]]);
  });

  it("whenToSeasonPlan_thenStrengthUnderTheLongRunThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m", heures: 1 },
        { type: "longue", label: "2h", heures: 2, renfo: ["Base A"] },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : « renfo » ne va que sur la séance « qualite »");
  });

  it("whenToSeasonPlan_thenLongRunNutritionIsKept", () => {
    // Given
    const file = seasonFile({
      phases: [
        {
          nom: "Base",
          semaines: [
            week({
              seances: [
                { type: "qualite", label: "R · 8×200 m", heures: 1 },
                { type: "longue", label: "3h", heures: 3, nutrition: "60 g/h" },
              ],
            }),
            week(),
            week(),
          ],
        },
      ],
    });

    // When
    const weeks = parse(file).weeks;

    // Then
    expect(weeks.map((entry) => entry.long_nutrition)).toEqual(["60 g/h", null, null]);
  });

  it("whenToSeasonPlan_thenNutritionOtherThanTextThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m", heures: 1 },
        { type: "longue", label: "3h", heures: 3, nutrition: 60 as unknown as string },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : « nutrition » doit être un texte, comme « 60 g/h »");
  });

  it("whenToSeasonPlan_thenNutritionOnTheQualitySessionThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R · 8×200 m", heures: 1, nutrition: "30 g/h" },
        { type: "longue", label: "3h", heures: 3 },
      ],
    });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : « nutrition » ne va que sur la séance « longue »");
  });

  it("whenToSeasonPlan_thenShockWeeksAreMarked", () => {
    // Given
    const file = seasonFile({ phases: [{ nom: "Base", semaines: [week(), week({ choc: true }), week()] }] });

    // When
    const weeks = parse(file).weeks;

    // Then
    expect(weeks.map((entry) => entry.shock)).toEqual([false, true, false]);
  });

  it("whenToSeasonPlan_thenShockOtherThanTrueOrFalseThrows", () => {
    // Given
    const file = oneWeek({ choc: "oui" as unknown as boolean });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : « choc » doit être true ou false");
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
    const file = oneWeek({ renfo: ["Base A", "VMA A"] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("test.yaml, S1 : séance de renfo « VMA A » inconnue");
  });

  it("whenToSeasonPlan_thenMissingLongRunThrows", () => {
    // Given
    const file = oneWeek({ seances: [{ type: "qualite", label: "R · 8×200 m", heures: 1 }] });

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("« seances » doit avoir une séance « longue »");
  });

  it("whenToSeasonPlan_thenUnknownSessionTypeThrows", () => {
    // Given
    const file = oneWeek({
      seances: [
        { type: "qualite", label: "R", heures: 1 },
        { type: "longue", label: "2h", heures: 2 },
        { type: "footing" as "longue", label: "1h", heures: 1 },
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
    const run = () => toSeasonPlan(file, "2027.yaml", library);

    // Then
    expect(run).toThrow("jour_j (2026-12-27) n'est pas en 2027");
  });

  it("whenToSeasonPlan_thenRenfoInsideASeasonThrows", () => {
    // Given
    const file = { ...seasonFile(), renfo: renfoFile() };

    // When
    const run = () => parse(file);

    // Then
    expect(run).toThrow("les séances vont dans app/data/renfo.yaml");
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
