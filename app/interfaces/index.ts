// API types (see the backend Swagger at /docs)

// Weekly sums are 0 for weeks without runs, weekly averages are null.
export type MetricValue = number | null;

export type DataSeriesType = Record<string, MetricValue[]>;

// One value per run; startTimeLocal is always included.
export type ActivityMetricsType = DataSeriesType & { startTimeLocal: string[] };

export type DateRange = { from?: string; to?: string };

// Daily hrTSS, fitness (CTL), fatigue (ATL) and form (TSB, from the day before).
export type TrainingLoadDaysType = { date: string[]; tss: number[]; ctl: number[]; atl: number[]; tsb: number[] };

// Season plan export (app/data/saison-2027-complet.json). Only the parts the site reads are typed.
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
  by_phase: Record<string, StrengthExercise[]>;
};

export type WeekStrength = {
  phase: string;
  sessions: string[];
};

export type SeasonPlanWeek = {
  week: number;
  start: string;
  end: string;
  phase_label: string;
  run_hours: number;
  elevation_gain_m: number;
  quality: { type: string | null; session: string };
  long_run: { description: string };
  strength: WeekStrength;
};

export type SeasonPlan = {
  name: string;
  race_day: string;
  // Shock weeks: only red alerts show.
  rules: { exceptional_weeks: number[] };
  strength_phases: { id: string; label: string; weeks: [number, number] }[];
  strength_sessions: StrengthSession[];
  strength_session_variants: Record<string, { base: string; label: string; blocks?: number[]; sets?: number }>;
  weeks: SeasonPlanWeek[];
};

// One plan week, flattened for the components.
export type PlanWeek = {
  week: number;
  start: string;
  end: string;
  run_hours: number;
  elevation_gain_m: number;
  quality_type: string;
  quality_session: string;
  long_description: string;
  strength: WeekStrength;
};
