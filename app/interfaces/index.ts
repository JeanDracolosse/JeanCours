// API types (see the backend Swagger at /docs)

// Weekly sums are 0 for weeks without runs, weekly averages are null.
export type MetricValue = number | null;

export type DataSeriesType = Record<string, MetricValue[]>;

// One value per run; startTimeLocal is always included, activityName when asked for.
export type ActivityMetricsType = DataSeriesType & { startTimeLocal: string[]; activityName?: (string | null)[] };

export type DateRange = { from?: string; to?: string };

// hrTSS, fitness (CTL), fatigue (ATL) and form (TSB). Weekly arrays are aligned with /index.
export type TrainingLoadWeeksType = { tss: MetricValue[]; ctl: MetricValue[]; atl: MetricValue[]; tsb: MetricValue[] };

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
  warning?: string | null;
  progression?: string | null;
};

export type StrengthSession = {
  id: string;
  title: string;
  when: string;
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
  phase: string;
  phase_label: string;
  week_type: string;
  week_type_label: string;
  run_hours: number;
  elevation_gain_m: number;
  strength_hours: number;
  quality: { type: string | null; session: string };
  long_run: { category: string; description: string };
  note: string | null;
  strength: WeekStrength;
};

export type SeasonRules = {
  rest_days_min: number;
  weekly_cap_hours: number;
  exceptional_weeks: number[];
  km_alert_vs_3wk_avg: number;
  monotony_alert: number;
};

export type SeasonPlan = {
  name: string;
  race_day: string;
  rules: SeasonRules;
  // lun … dim and back_to_back: what each day holds in a usual week.
  weekly_template: Record<"lun" | "mar" | "mer" | "jeu" | "ven" | "sam" | "dim" | "back_to_back", string>;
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
  week_type: string;
  week_type_label: string;
  run_hours: number;
  elevation_gain_m: number;
  quality_type: string;
  quality_session: string;
  long_category: string;
  long_description: string;
  strength: WeekStrength;
};

// null status: no threshold to compare with (missing data or threshold not set).
export type IndicatorStatus = "ok" | "orange" | null;

export type Indicator = { value: number | null; status: IndicatorStatus };

// Optional threshold from .env; without it freshness has no color.
export type IndicatorThresholds = { tsbOrangeBelow?: number };

// Chart types

// One backend metric as a chart shows it.
export type ChartMetric = {
  metric: string;
  // sum / avg: /metricsSumByWeek or /metricsAvgByWeek (season), /metricsByActivity (week, one value per run).
  // trainingLoad: a key of /trainingLoad (weekly). computed: worked out on the page (e.g. weekly monotony).
  aggregation: "sum" | "avg" | "trainingLoad" | "computed";
  // Stored value → displayed value (e.g. seconds → hours). Identity when missing.
  scale?: (value: number) => number;
  format: (value: number) => string;
  // Lower is better (e.g. pace in min/km): the axis is reversed so better is up.
  lowerIsBetter?: boolean;
  // Legend name, for charts with several series (zones).
  name?: string;
};

// trend: one metric, one small chart (column for a week's total, line for a level). zones: 5 metrics stacked at 100 %.
export type ChartSpec = {
  label: string;
  kind: "trend" | "zones";
  type?: "line" | "column";
  metrics: ChartMetric[];
};

// One card of the season page.
export type ChartGroup = {
  id: string;
  title: string;
  description: JSX.Element;
  icon: (iconColor: string, size: number) => JSX.Element;
  charts: ChartSpec[];
};
