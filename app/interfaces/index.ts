// API types (see the backend Swagger at /docs)

// Weekly sums are 0 for weeks without runs, weekly averages are null.
export type MetricValue = number | null;

export type DataSeriesType = Record<string, MetricValue[]>;

// One value per run; startTimeLocal is always included.
export type ActivityMetricsType = DataSeriesType & { startTimeLocal: string[] };

export type DateRange = { from?: string; to?: string };

// Daily hrTSS, fitness (CTL), fatigue (ATL) and form (TSB, from the day before).
export type TrainingLoadDaysType = { date: string[]; tss: number[]; ctl: number[]; atl: number[]; tsb: number[] };

// Hand-written season files, as parsed: app/data/saisons/*.yaml (keys in French).
export type SeasonFileSession = { type: "qualite" | "longue"; label: string };

export type SeasonFileWeek = {
  heures: number;
  dplus: number;
  // One qualite and one longue.
  seances: SeasonFileSession[];
  // Strength session ids of the season's renfo; missing means none.
  renfo?: string[];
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
  seances: Record<string, { titre: string; duree: string; echauffement?: string; exercices: RenfoFileExercise[] }>;
  variantes?: Record<string, { base: string; titre: string; blocs?: number[]; series?: number }>;
};

export type SeasonFile = {
  nom: string;
  jour_j: string;
  // Monday of week 1.
  debut: string;
  phases: { nom: string; semaines: SeasonFileWeek[] }[];
  renfo?: RenfoFile;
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
  id: string;
  title: string;
  duration: string;
  warmup?: string;
  exercises: StrengthExercise[];
};

export type StrengthVariant = { base: string; label: string; blocks?: number[]; sets?: number };

export type StrengthLibrary = {
  sessions: StrengthSession[];
  variants: Record<string, StrengthVariant>;
};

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
  quality_session: string;
  long_description: string;
  // Strength session ids of the season's renfo.
  strength: string[];
  // Shock week: only red alerts show.
  exceptional: boolean;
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
  renfo: StrengthLibrary;
  weeks: PlanWeek[];
};
