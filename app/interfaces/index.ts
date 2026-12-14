// API types: the backend's /dashboard/* routes (Swagger at /docs). The backend computes, judges and formats; `display`
// texts are shown as they come.

export type DateRange = { from: string; to: string };

// « planned » never comes from the backend: the front puts it on a shock week's hours and D+ (withShockWeeks).
export type Level = "ok" | "orange" | "red" | "planned";

// An alert line of a graph, in the unit of the series.
export type ThresholdLine = { value: number; display: string; level: Level };

// The dotted reference line (« moy. », « max », « lun. »); all null when none.
export type Reference = { value: number | null; display: string | null; label: string | null };

export type SeriesPart = { value: number; display: string };

export type SeriesPoint = {
  // A day (week page, day metrics) or the Monday of a week.
  x: string;
  value: number | null;
  display: string | null;
  level: Level | null;
  // zones only: Z1 to Z5.
  parts?: SeriesPart[] | null;
};

export type MetricGroup = "Charge" | "Fatigue" | "Semaine" | "Intensité";

export type Metric = {
  id: string;
  group: MetricGroup;
  label: string;
  subtitle: string | null;
  value: number | null;
  display: string | null;
  // Set for the 10 alerts and vfc only.
  level: Level | null;
  thresholds: ThresholdLine[];
  reference: Reference;
  series: SeriesPoint[];
};

export type Total = { value: number; display: string };

export type WeekDashboard = {
  monday: string;
  days: string[];
  status: "ok" | "vigilance" | "stop";
  totals: { hours: Total; dplus: Total };
  metrics: Metric[];
};

export type SeasonDashboard = {
  weeks: string[];
  // Aligned with weeks.
  hours: Total[];
  dplus: Total[];
  metrics: Metric[];
};

// Hand-written season files, as parsed: app/data/saisons/*.yaml (keys in French).
// heures, dplus: the session's amounts, counted in « Reste » once clicked; heures is required except on the race.
// label: required on the quality session. nutrition: long run only, as written (« 60 g/h »).
// renfo: quality session only, the strength done the same evening.
export type SeasonFileSession = {
  type: "qualite" | "longue";
  label?: string;
  heures?: number;
  dplus?: number;
  nutrition?: string;
  renfo?: string[];
};

export type SeasonFileWeek = {
  heures: number;
  dplus: number;
  // One qualite and one longue.
  seances: SeasonFileSession[];
  // Strength session names from app/data/renfo.yaml, done on another day; missing means none.
  renfo?: string[];
  // Shock week: hours and D+ alerts show « prévu » while done stays near the plan.
  choc?: boolean;
};

export type RenfoFileExercise = {
  nom: string;
  // Done during the previous exercise's rest: same block.
  enchaine?: boolean;
  series: string;
  tempo?: string;
  repos?: string;
  charge?: string;
  consignes?: string[];
  progression?: string;
};

export type RenfoFile = {
  // Keyed by the session's name.
  seances: Record<string, { titre: string; duree: string; echauffement?: string; exercices: RenfoFileExercise[] }>;
};

export type SeasonFile = {
  nom: string;
  jour_j: string;
  // Monday of week 1.
  debut: string;
  phases: { nom: string; semaines: SeasonFileWeek[] }[];
};

// The plan as the site reads it.
export type StrengthExercise = {
  block?: number;
  superset_with_previous?: boolean;
  name: string;
  sets: string;
  tempo?: string | null;
  rest?: string | null;
  load?: string | null;
  how?: string[];
  progression?: string | null;
};

export type StrengthSession = {
  name: string;
  title: string;
  duration: string;
  warmup?: string;
  exercises: StrengthExercise[];
};

export type StrengthLibrary = {
  sessions: StrengthSession[];
};

// A run session of the plan: "" and 0 when the file gives none (hours: the race only).
export type PlanSession = { label: string; hours: number; dplus: number };

// One plan week, flattened for the components.
export type PlanWeek = {
  // The season's race year.
  year: number;
  week: number;
  start: string;
  end: string;
  run_hours: number;
  elevation_gain_m: number;
  quality_type: string;
  quality: PlanSession;
  long: PlanSession;
  // The long run's nutrition as written (« 60 g/h »), null when none.
  long_nutrition: string | null;
  // Strength sessions of app/data/renfo.yaml, by name: with the quality session, and on another day.
  quality_strength: string[];
  strength: string[];
  shock: boolean;
};

export type SeasonPlan = {
  // The race year names the season.
  year: number;
  name: string;
  raceDay: string;
  // Monday of the first week and Sunday of the last.
  start: string;
  end: string;
  phases: { name: string; weeks: number }[];
  weeks: PlanWeek[];
};
