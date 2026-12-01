import { NextRequest, NextResponse } from 'next/server';
import { operatorPasswordMatches } from '@/lib/operatorAuth';
import { upsertFitnessReading } from '@/lib/operatorFitnessStorage';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { after } from 'next/server';
import { everfitConfigured, isLiftingWorkout, syncEverfit } from '@/lib/everfitServerSync';

// Room for the Everfit pull that runs after the reply (see after() below).
export const maxDuration = 60;

type HealthAutoExportPoint = {
  qty?: number
  date?: string
}

type HealthAutoExportMetric = {
  name?: string
  units?: string
  data?: HealthAutoExportPoint[]
}

const DEFAULT_HEIGHT_M = 1.5748;

function authed(req: NextRequest) {
  const url = new URL(req.url);
  const queryToken = url.searchParams.get('token') ?? '';
  const syncToken = process.env.OPERATOR_SYNC_TOKEN;
  if (syncToken && queryToken === syncToken) return true;

  const bearer = req.headers.get('authorization') ?? '';
  if (syncToken && bearer === `Bearer ${syncToken}`) return true;

  const pw = req.headers.get('x-operator-pw') ?? '';
  return operatorPasswordMatches(pw);
}

function parseNumber(value: unknown) {
  const num = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(num) ? num : null;
}

// Health Auto Export wraps most metrics as {qty, units} — handle both shapes.
function qtyOf(value: unknown): { qty: number | null; units: string | undefined } {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    return {
      qty: parseNumber(obj.qty ?? obj.value),
      units: typeof obj.units === 'string' ? obj.units : typeof obj.unit === 'string' ? obj.unit : undefined,
    };
  }
  return { qty: parseNumber(value), units: undefined };
}

function parseDay(value: string | undefined | null) {
  if (!value) return null;
  const matched = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return matched?.[1] ?? null;
}

function parseAt(value: string | undefined | null) {
  if (!value) return Number.NEGATIVE_INFINITY;
  const trimmed = value.trim();
  const normalized = trimmed
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{2})(\d{2})$/, '$1T$2$3:$4')
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})Z$/, '$1T$2Z')
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/, '$1T$2')
    .replace(' ', 'T');
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? Number.NEGATIVE_INFINITY : parsed.getTime();
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function toPercent(value: number | null) {
  if (value === null) return 0;
  const percent = value <= 1.2 ? value * 100 : value;
  return Math.max(0, Math.min(100, round(percent, 1)));
}

function pickMetric(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = parseNumber(source[key]);
    if (value !== null) return value;
  }
  return null;
}

function convertMassToKg(value: number, unit: string | undefined) {
  switch ((unit ?? '').toLowerCase()) {
    case 'kg':
      return value;
    case 'g':
      return value / 1000;
    case 'lb':
    case 'lbs':
      return value * 0.45359237;
    case 'oz':
      return value * 0.0283495231;
    case 'st':
    case 'stone':
    case 'stones':
      return value * 6.35029318;
    default:
      return value;
  }
}

function convertHeightToMeters(value: number, unit: string | undefined) {
  switch ((unit ?? '').toLowerCase()) {
    case 'm':
      return value;
    case 'cm':
      return value / 100;
    case 'in':
      return value * 0.0254;
    case 'ft':
      return value * 0.3048;
    default:
      return value;
  }
}

function latestMetricPoint(metric: HealthAutoExportMetric | undefined, day?: string | null) {
  if (!metric?.data?.length) return null;

  let best: HealthAutoExportPoint | null = null;
  let bestAt = Number.NEGATIVE_INFINITY;

  for (const point of metric.data) {
    if (point.qty === undefined || !point.date) continue;
    if (day && parseDay(point.date) !== day) continue;
    const at = parseAt(point.date);
    if (at >= bestAt) {
      best = point;
      bestAt = at;
    }
  }

  return best;
}

// HAE's metric names use snake_case but the exact spelling shifts across
// versions ("weight_body_mass" vs older "weight_&_body_mass" vs plain
// "weight"). Normalise both sides before matching so a Weight metric is
// recognised whatever it's called.
function normaliseMetricKey(value: string | undefined): string {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function pickHaeMetric(metrics: HealthAutoExportMetric[], candidates: string[]) {
  const normalised = metrics.map((metric) => ({ metric, key: normaliseMetricKey(metric.name) }));
  // Exact-match first, then fall back to substring (handles "weight" inside
  // "weight_body_mass" and similar drift).
  for (const candidate of candidates) {
    const exact = normalised.find((row) => row.key === candidate);
    if (exact) return exact.metric;
  }
  for (const candidate of candidates) {
    const partial = normalised.find((row) => row.key.includes(candidate));
    if (partial) return partial.metric;
  }
  return undefined;
}

function parseHealthAutoExportPayload(payload: Record<string, unknown>) {
  const root = (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? payload.data
    : payload) as Record<string, unknown>;
  const metrics = Array.isArray(root.metrics) ? (root.metrics as HealthAutoExportMetric[]) : null;
  if (!metrics || metrics.length === 0) return null;

  const weightMetric = pickHaeMetric(metrics, ['weight_body_mass', 'body_mass', 'weight']);
  const weightPoint = latestMetricPoint(weightMetric);
  if (!weightMetric || !weightPoint || weightPoint.qty === undefined || !weightPoint.date) return null;

  const day = parseDay(weightPoint.date);
  if (!day) return null;

  const heightMetric = pickHaeMetric(metrics, ['height']);
  const bmiMetric = pickHaeMetric(metrics, ['body_mass_index', 'bmi']);
  const bodyFatMetric = pickHaeMetric(metrics, ['body_fat_percentage', 'body_fat']);
  const leanMetric = pickHaeMetric(metrics, ['lean_body_mass', 'lean_mass']);
  const waterMetric = pickHaeMetric(metrics, ['body_water_mass', 'body_water']);
  const boneMetric = pickHaeMetric(metrics, ['bone_mass']);

  const weight = round(convertMassToKg(weightPoint.qty, weightMetric.units), 2);
  const heightPoint = latestMetricPoint(heightMetric, day);
  const heightM = heightPoint?.qty !== undefined ? convertHeightToMeters(heightPoint.qty, heightMetric?.units) : DEFAULT_HEIGHT_M;

  const bmiPoint = latestMetricPoint(bmiMetric, day);
  const bodyFatPoint = latestMetricPoint(bodyFatMetric, day);
  const leanMassPoint = latestMetricPoint(leanMetric, day);
  const waterMassPoint = latestMetricPoint(waterMetric, day);
  const boneMassPoint = latestMetricPoint(boneMetric, day);

  return {
    date: day,
    weight,
    bmi: round(bmiPoint?.qty ?? weight / (heightM * heightM), 1),
    body_fat: toPercent(bodyFatPoint?.qty ?? null),
    water: waterMassPoint?.qty !== undefined ? toPercent((convertMassToKg(waterMassPoint.qty, waterMetric?.units) / weight) * 100) : 0,
    muscle_mass: leanMassPoint?.qty !== undefined ? toPercent((convertMassToKg(leanMassPoint.qty, leanMetric?.units) / weight) * 100) : 0,
    bone_mass: boneMassPoint?.qty !== undefined ? round(convertMassToKg(boneMassPoint.qty, boneMetric?.units), 2) : 0,
  };
}

function normalisePayload(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const payload = body as Record<string, unknown>;
  const healthAutoExport = parseHealthAutoExportPayload(payload);
  if (healthAutoExport) return healthAutoExport;

  const source = (payload.reading && typeof payload.reading === 'object' && !Array.isArray(payload.reading)
    ? payload.reading
    : payload.metrics && typeof payload.metrics === 'object' && !Array.isArray(payload.metrics)
    ? payload.metrics
    : payload) as Record<string, unknown>;

  const dateValue = (source.date ?? source.recordedAt ?? source.timestamp ?? payload.date ?? payload.recordedAt) as string | undefined;
  const day = typeof dateValue === 'string' && dateValue.length >= 10
    ? dateValue.slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const weight = pickMetric(source, ['weight', 'bodyWeight', 'weightKg', 'bodyWeightKg']);
  if (!weight) return null;

  const heightM = pickMetric(source, ['heightM', 'height']) ?? DEFAULT_HEIGHT_M;
  const bmi = pickMetric(source, ['bmi', 'bodyMassIndex']) ?? round(weight / (heightM * heightM), 1);
  const bodyFat = toPercent(pickMetric(source, ['bodyFat', 'bodyFatPercentage']));

  const waterPercent = pickMetric(source, ['water', 'waterPct', 'bodyWaterPercentage']);
  const waterMassKg = pickMetric(source, ['waterMassKg', 'bodyWaterMassKg', 'bodyWaterMass']);
  const water = waterPercent !== null
    ? toPercent(waterPercent)
    : waterMassKg !== null
    ? toPercent((waterMassKg / weight) * 100)
    : 0;

  const musclePercent = pickMetric(source, ['muscleMass', 'musclePct', 'leanMassPercentage']);
  const leanMassKg = pickMetric(source, ['leanMassKg', 'leanBodyMassKg', 'leanBodyMass']);
  const muscleMass = musclePercent !== null
    ? toPercent(musclePercent)
    : leanMassKg !== null
    ? toPercent((leanMassKg / weight) * 100)
    : 0;

  const boneMassDirect = pickMetric(source, ['boneMass', 'boneMassKg']);
  const boneMass = boneMassDirect !== null ? round(boneMassDirect, 2) : 0;

  return {
    date: day,
    weight: round(weight, 2),
    bmi: round(bmi, 1),
    body_fat: bodyFat,
    water,
    muscle_mass: muscleMass,
    bone_mass: boneMass,
  };
}

// ─── Daily activity / heart / sleep metrics ──────────────────────────────────

type DailyMetricRow = {
  date: string;
  steps: number | null;
  active_energy_kcal: number | null;
  basal_energy_kcal: number | null;
  exercise_minutes: number | null;
  stand_hours: number | null;
  distance_km: number | null;
  resting_hr: number | null;
  hrv_ms: number | null;
  walking_hr_avg: number | null;
  vo2_max: number | null;
  sleep_total_min: number | null;
  sleep_in_bed_min: number | null;
  sleep_rem_min: number | null;
  sleep_deep_min: number | null;
  sleep_core_min: number | null;
  sleep_awake_min: number | null;
  dietary_energy_kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
  water_ml: number | null;
  menstrual_flow: number | null;
};

/**
 * Columns introduced after the table's original migration. If the operator has
 * not run the corresponding .sql yet, the sync drops these rather than failing.
 */
const OPTIONAL_COLUMNS = ['menstrual_flow', 'basal_energy_kcal'] as const;

function emptyDaily(date: string): DailyMetricRow {
  return {
    date,
    steps: null,
    active_energy_kcal: null,
    basal_energy_kcal: null,
    exercise_minutes: null,
    stand_hours: null,
    distance_km: null,
    resting_hr: null,
    hrv_ms: null,
    walking_hr_avg: null,
    vo2_max: null,
    sleep_total_min: null,
    sleep_in_bed_min: null,
    sleep_rem_min: null,
    sleep_deep_min: null,
    sleep_core_min: null,
    sleep_awake_min: null,
    dietary_energy_kcal: null,
    protein_g: null,
    carbs_g: null,
    fat_g: null,
    fiber_g: null,
    sugar_g: null,
    water_ml: null,
    menstrual_flow: null,
  };
}

function convertDistanceToKm(value: number, unit: string | undefined) {
  switch ((unit ?? '').toLowerCase()) {
    case 'km':
      return value;
    case 'm':
      return value / 1000;
    case 'mi':
      return value * 1.609344;
    case 'ft':
      return value * 0.0003048;
    case 'yd':
      return value * 0.0009144;
    default:
      return value;
  }
}

function convertEnergyToKcal(value: number, unit: string | undefined) {
  switch ((unit ?? '').toLowerCase()) {
    case 'kcal':
    case 'cal':
      return value;
    case 'kj':
      return value / 4.184;
    case 'j':
      return value / 4184;
    default:
      return value;
  }
}

function convertDurationToMinutes(value: number, unit: string | undefined) {
  switch ((unit ?? '').toLowerCase()) {
    case 'min':
    case 'mins':
    case 'minutes':
      return value;
    case 'hr':
    case 'hrs':
    case 'hour':
    case 'hours':
      return value * 60;
    case 's':
    case 'sec':
    case 'seconds':
      return value / 60;
    default:
      return value;
  }
}

// Accumulator that takes the latest value per day (for "snapshot" metrics like HR).
function setLatest(target: Map<string, DailyMetricRow>, key: keyof DailyMetricRow, points: HealthAutoExportPoint[], transform?: (qty: number) => number) {
  for (const p of points) {
    if (p.qty === undefined || !p.date) continue;
    const day = parseDay(p.date);
    if (!day) continue;
    const row = target.get(day) ?? emptyDaily(day);
    const value = transform ? transform(p.qty) : p.qty;
    if (Number.isFinite(value)) {
      (row[key] as number | null) = round(value, 2);
      target.set(day, row);
    }
  }
}

// Accumulator that sums values per day (for cumulative metrics like steps/energy).
function setSum(target: Map<string, DailyMetricRow>, key: keyof DailyMetricRow, points: HealthAutoExportPoint[], transform?: (qty: number) => number) {
  const sums = new Map<string, number>();
  for (const p of points) {
    if (p.qty === undefined || !p.date) continue;
    const day = parseDay(p.date);
    if (!day) continue;
    const value = transform ? transform(p.qty) : p.qty;
    if (!Number.isFinite(value)) continue;
    sums.set(day, (sums.get(day) ?? 0) + value);
  }
  for (const [day, total] of sums) {
    const row = target.get(day) ?? emptyDaily(day);
    (row[key] as number | null) = round(total, 2);
    target.set(day, row);
  }
}

// Accumulator that keeps the largest value seen for a day (for graded metrics
// where the day should read as its strongest reading, not its last).
function setMax(target: Map<string, DailyMetricRow>, key: keyof DailyMetricRow, points: HealthAutoExportPoint[], transform?: (qty: number) => number) {
  for (const p of points) {
    if (p.qty === undefined || !p.date) continue;
    const day = parseDay(p.date);
    if (!day) continue;
    const value = transform ? transform(p.qty) : p.qty;
    if (!Number.isFinite(value)) continue;
    const row = target.get(day) ?? emptyDaily(day);
    const prev = row[key] as number | null;
    if (prev == null || value > prev) (row[key] as number | null) = value;
    target.set(day, row);
  }
}

// Sleep analysis points come as objects with stage durations rather than `qty`.
type SleepPoint = {
  date?: string;
  startDate?: string;
  endDate?: string;
  sleepStart?: string;
  sleepEnd?: string;
  inBedStart?: string;
  inBedEnd?: string;
  asleep?: number;
  inBed?: number;
  awake?: number;
  deep?: number;
  core?: number;
  rem?: number;
  value?: string; // older format ("InBed", "Asleep", "REM", etc.)
};

function minutesBetween(a: string | undefined, b: string | undefined) {
  if (!a || !b) return null;
  const start = parseAt(a);
  const end = parseAt(b);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return Math.round((end - start) / 60000);
}

function applySleep(target: Map<string, DailyMetricRow>, metric: HealthAutoExportMetric | undefined) {
  if (!metric?.data?.length) return;

  // Group by the day the user *woke up* on — that's the canonical "sleep night" date.
  const dayBuckets = new Map<string, { total: number; inBed: number; rem: number; deep: number; core: number; awake: number }>();

  for (const raw of metric.data as SleepPoint[]) {
    const wakeIso = raw.sleepEnd ?? raw.endDate ?? raw.inBedEnd ?? raw.date;
    const day = parseDay(wakeIso);
    if (!day) continue;

    const bucket = dayBuckets.get(day) ?? { total: 0, inBed: 0, rem: 0, deep: 0, core: 0, awake: 0 };

    const asleep = typeof raw.asleep === 'number' ? raw.asleep : null;
    const inBed = typeof raw.inBed === 'number'
      ? raw.inBed
      : minutesBetween(raw.inBedStart, raw.inBedEnd);
    const rem = typeof raw.rem === 'number' ? raw.rem : null;
    const deep = typeof raw.deep === 'number' ? raw.deep : null;
    const core = typeof raw.core === 'number' ? raw.core : null;
    const awake = typeof raw.awake === 'number' ? raw.awake : null;

    if (asleep !== null) bucket.total += asleep;
    else if (rem !== null || deep !== null || core !== null) {
      bucket.total += (rem ?? 0) + (deep ?? 0) + (core ?? 0);
    } else {
      const computed = minutesBetween(raw.sleepStart, raw.sleepEnd);
      if (computed !== null) bucket.total += computed;
    }

    if (inBed !== null) bucket.inBed += inBed;
    if (rem !== null) bucket.rem += rem;
    if (deep !== null) bucket.deep += deep;
    if (core !== null) bucket.core += core;
    if (awake !== null) bucket.awake += awake;

    dayBuckets.set(day, bucket);
  }

  for (const [day, b] of dayBuckets) {
    const row = target.get(day) ?? emptyDaily(day);
    if (b.total > 0) row.sleep_total_min = Math.round(b.total);
    if (b.inBed > 0) row.sleep_in_bed_min = Math.round(b.inBed);
    if (b.rem > 0) row.sleep_rem_min = Math.round(b.rem);
    if (b.deep > 0) row.sleep_deep_min = Math.round(b.deep);
    if (b.core > 0) row.sleep_core_min = Math.round(b.core);
    if (b.awake > 0) row.sleep_awake_min = Math.round(b.awake);
    target.set(day, row);
  }
}

function parseDailyMetrics(payload: Record<string, unknown>): DailyMetricRow[] {
  const root = (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? payload.data
    : payload) as Record<string, unknown>;
  const metrics = Array.isArray(root.metrics) ? (root.metrics as HealthAutoExportMetric[]) : null;
  if (!metrics || metrics.length === 0) return [];

  const byName = new Map(metrics.map((m) => [(m.name ?? '').toLowerCase(), m]));
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const m = byName.get(k);
      if (m) return m;
    }
    return undefined;
  };

  const target = new Map<string, DailyMetricRow>();

  // Activity (cumulative across the day → sum)
  const steps = get('step_count', 'steps');
  if (steps?.data) setSum(target, 'steps', steps.data, Math.round);

  const energy = get('active_energy', 'active_energy_burned');
  if (energy?.data) setSum(target, 'active_energy_kcal', energy.data, (q) => convertEnergyToKcal(q, energy.units));

  // Total burn is basal + active. Active alone is the Move ring, typically a
  // few hundred kcal, and publishing it as a day's expenditure would make every
  // energy comparison against a Garmin (which reports the total) meaningless.
  const basal = get('basal_energy_burned', 'basal_energy', 'resting_energy');
  if (basal?.data) setSum(target, 'basal_energy_kcal', basal.data, (q) => convertEnergyToKcal(q, basal.units));

  const exercise = get('apple_exercise_time', 'exercise_time');
  if (exercise?.data) setSum(target, 'exercise_minutes', exercise.data, (q) => Math.round(convertDurationToMinutes(q, exercise.units)));

  const stand = get('apple_stand_hour', 'apple_stand_time', 'stand_hours');
  if (stand?.data) setSum(target, 'stand_hours', stand.data, Math.round);

  const distance = get('walking_running_distance', 'distance_walking_running');
  if (distance?.data) setSum(target, 'distance_km', distance.data, (q) => convertDistanceToKm(q, distance.units));

  // Heart (snapshot → latest)
  const restingHr = get('resting_heart_rate');
  if (restingHr?.data) setLatest(target, 'resting_hr', restingHr.data, Math.round);

  const hrv = get('heart_rate_variability');
  if (hrv?.data) setLatest(target, 'hrv_ms', hrv.data);

  const walkingHr = get('walking_heart_rate_average');
  if (walkingHr?.data) setLatest(target, 'walking_hr_avg', walkingHr.data, Math.round);

  const vo2 = get('vo2_max');
  if (vo2?.data) setLatest(target, 'vo2_max', vo2.data);

  // Sleep
  applySleep(target, get('sleep_analysis'));

  // Nutrition (MyFitnessPal → Apple Health → Auto Export)
  const dietary = get('dietary_energy', 'dietary_energy_consumed');
  if (dietary?.data) setSum(target, 'dietary_energy_kcal', dietary.data, (q) => convertEnergyToKcal(q, dietary.units));

  const protein = get('protein');
  if (protein?.data) setSum(target, 'protein_g', protein.data);

  const carbs = get('carbohydrates', 'carbs');
  if (carbs?.data) setSum(target, 'carbs_g', carbs.data);

  const fat = get('total_fat', 'fat', 'fat_total');
  if (fat?.data) setSum(target, 'fat_g', fat.data);

  const fiber = get('fiber', 'dietary_fiber');
  if (fiber?.data) setSum(target, 'fiber_g', fiber.data);

  const sugar = get('dietary_sugar', 'sugar');
  if (sugar?.data) setSum(target, 'sugar_g', sugar.data);

  const water = get('dietary_water', 'water');
  if (water?.data) setSum(target, 'water_ml', water.data, (q) => {
    const unit = (water.units ?? '').toLowerCase();
    if (unit === 'l' || unit === 'litre' || unit === 'liter') return q * 1000;
    if (unit === 'fl_oz' || unit === 'fl oz' || unit === 'oz') return q * 29.5735;
    return q; // assume ml
  });

  // Cycle. Apple Health can log more than one flow entry in a day, so the day
  // takes the heaviest — a day with any bleeding is a flow day regardless of
  // what else was recorded alongside it.
  const flow = get('menstrual_flow', 'menstrual_flow_level', 'cycle_tracking_menstrual_flow');
  if (flow?.data) setMax(target, 'menstrual_flow', flow.data, (q) => Math.max(0, Math.min(3, Math.round(q))));

  return Array.from(target.values()).sort((a, b) => a.date.localeCompare(b.date));
}

// ─── Meals ───────────────────────────────────────────────────────────────────
//
// MyFitnessPal writes nutrition to Apple Health one meal at a time. With
// Health Auto Export's "Aggregate data" off, each meal arrives as its own
// timestamped point, so calories and macros sharing a timestamp are one meal.
// A day that arrives as a single point is a daily total, not meals, and is
// left alone rather than presented as one.

export type MealEntry = { at: string; name: string; kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null };

const MEAL_TZ = 'Europe/London';

function mealName(at: string, given: unknown): string {
  if (typeof given === 'string' && given.trim()) return given.trim().slice(0, 40);
  const t = new Date(parseAt(at));
  if (!Number.isFinite(t.getTime())) return 'Meal';
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: MEAL_TZ, hour: '2-digit', minute: '2-digit', hour12: false })
    .format(t).split(':').map(Number);
  const mins = h * 60 + m;
  if (mins < 10 * 60 + 30) return 'Breakfast';
  if (mins < 14 * 60 + 30) return 'Lunch';
  if (mins >= 17 * 60 && mins < 21 * 60 + 30) return 'Dinner';
  return 'Snack';
}

export function parseMeals(payload: Record<string, unknown>): Map<string, MealEntry[]> {
  const root = (payload.data && typeof payload.data === 'object' ? payload.data : payload) as Record<string, unknown>;
  const metrics = Array.isArray(root.metrics) ? (root.metrics as HealthAutoExportMetric[]) : [];
  const find = (...names: string[]) => metrics.find((m) => m.name && names.includes(m.name.toLowerCase()));
  const series: Array<[keyof Omit<MealEntry, 'at' | 'name'>, HealthAutoExportMetric | undefined, (q: number, u?: string) => number]> = [
    ['kcal', find('dietary_energy', 'dietary_energy_consumed'), (q, u) => convertEnergyToKcal(q, u)],
    ['proteinG', find('protein'), (q) => q],
    ['carbsG', find('carbohydrates', 'carbs'), (q) => q],
    ['fatG', find('total_fat', 'fat', 'fat_total'), (q) => q],
  ];

  const byDay = new Map<string, Map<string, MealEntry>>();
  for (const [key, metric, conv] of series) {
    for (const p of metric?.data ?? []) {
      if (p.qty === undefined || !p.date) continue;
      const day = parseDay(p.date);
      if (!day) continue;
      const meals = byDay.get(day) ?? new Map<string, MealEntry>();
      const raw = p as Record<string, unknown>;
      const meal = meals.get(p.date) ?? { at: p.date, name: mealName(p.date, raw.meal ?? raw.mealType ?? raw.name), kcal: null, proteinG: null, carbsG: null, fatG: null };
      const v = conv(p.qty, metric?.units);
      if (Number.isFinite(v)) meal[key] = Math.round(((meal[key] ?? 0) + v) * 10) / 10;
      meals.set(p.date, meal);
      byDay.set(day, meals);
    }
  }

  const out = new Map<string, MealEntry[]>();
  for (const [day, meals] of byDay) {
    const list = [...meals.values()].filter((m) => (m.kcal ?? 0) > 0)
      .sort((a, b) => parseAt(a.at) - parseAt(b.at));
    if (list.length >= 2) out.set(day, list);
  }
  return out;
}

/**
 * Stores meals beside the day's totals, merged with what is already there by
 * timestamp, since an export window may carry only some of the day. Runs on
 * its own so a database without the meals column yet loses nothing else.
 */
async function saveMeals(meals: Map<string, MealEntry[]>) {
  let saved = 0;
  for (const [day, incoming] of meals) {
    try {
      const { data, error } = await supabaseAdmin.from('operator_daily_metrics').select('meals').eq('date', day).maybeSingle();
      if (error) return { saved, error: error.message };
      const prev = Array.isArray((data as { meals?: unknown } | null)?.meals) ? ((data as { meals: MealEntry[] }).meals) : [];
      const merged = new Map(prev.map((m) => [m.at, m]));
      for (const m of incoming) merged.set(m.at, m);
      const list = [...merged.values()].sort((a, b) => parseAt(a.at) - parseAt(b.at));
      const { error: upErr } = await supabaseAdmin.from('operator_daily_metrics').update({ meals: list }).eq('date', day);
      if (upErr) return { saved, error: upErr.message };
      saved++;
    } catch (e) {
      return { saved, error: String(e).slice(0, 120) };
    }
  }
  return { saved, error: null };
}

// ─── Workouts ────────────────────────────────────────────────────────────────

type WorkoutRow = {
  started_at: string;
  ended_at: string | null;
  type: string | null;
  duration_min: number | null;
  energy_kcal: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  distance_km: number | null;
  source: string | null;
  raw: unknown;
};

type RawWorkout = Record<string, unknown> & {
  name?: string;
  workoutName?: string;
  start?: string;
  startDate?: string;
  end?: string;
  endDate?: string;
  duration?: number;
  totalEnergyBurned?: number;
  activeEnergyBurned?: number;
  totalDistance?: number;
  distance?: number;
  avgHeartRate?: number;
  averageHeartRate?: number;
  maxHeartRate?: number;
  source?: string;
  energyUnits?: string;
  distanceUnits?: string;
  durationUnits?: string;
};

/**
 * A Health Auto Export timestamp as an ISO string.
 *
 * The format is "2026-08-25 07:05:00 +0100". Normalising it in two independent
 * steps used to insert a second "T" — the offset became "T+01:00" and then the
 * date's own space became "T" as well, producing "2026-08-25T07:05:00T+01:00",
 * which is an Invalid Date. Every workout was therefore skipped for want of a
 * start time, silently, because the parser drops undated entries. The whole
 * shape is matched in one pass instead, the way parseAt already did it.
 */
function isoOrNull(value: string | undefined) {
  if (!value) return null;
  const normalized = value.trim()
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ?([+-]\d{2}):?(\d{2})$/, '$1T$2$3:$4')
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})Z$/, '$1T$2Z')
    .replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/, '$1T$2');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function parseWorkouts(payload: Record<string, unknown>): WorkoutRow[] {
  const root = (payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? payload.data
    : payload) as Record<string, unknown>;
  const list = Array.isArray(root.workouts) ? (root.workouts as RawWorkout[]) : null;
  if (!list || list.length === 0) return [];

  const rows: WorkoutRow[] = [];
  for (const w of list) {
    const started = isoOrNull(w.start ?? w.startDate);
    if (!started) continue;
    const ended = isoOrNull(w.end ?? w.endDate);

    // v2 calls this `totalEnergy`; v1 called it `totalEnergyBurned`.
    const energyParsed = qtyOf(w.totalEnergy ?? w.totalEnergyBurned ?? w.activeEnergyBurned);
    const energy = energyParsed.qty !== null
      ? round(convertEnergyToKcal(energyParsed.qty, energyParsed.units ?? w.energyUnits), 1)
      : null;

    const distanceParsed = qtyOf(w.totalDistance ?? w.distance);
    const distance = distanceParsed.qty !== null
      ? round(convertDistanceToKm(distanceParsed.qty, distanceParsed.units ?? w.distanceUnits), 2)
      : null;

    // Start and end are unambiguous, so they decide the duration whenever both
    // are present. The `duration` field is only a fallback, because Health Auto
    // Export sends a workout's duration as a bare number of SECONDS while the
    // shared converter reads an unlabelled value as minutes — taking it at face
    // value would record a 55-minute session as 55 hours.
    const durationParsed = qtyOf(w.duration);
    const spanMin = ended ? minutesBetween(started, ended) : null;

    let duration: number | null = null;
    if (spanMin !== null) {
      duration = round(spanMin, 1);
    } else if (durationParsed.qty !== null) {
      const units = durationParsed.units ?? w.durationUnits;
      duration = units
        ? round(convertDurationToMinutes(durationParsed.qty, units), 1)
        : round(durationParsed.qty / 60, 1);
    }

    const avgHrParsed = qtyOf(w.avgHeartRate ?? w.averageHeartRate);
    const maxHrParsed = qtyOf(w.maxHeartRate);

    rows.push({
      started_at: started,
      ended_at: ended,
      type: (w.name ?? w.workoutName ?? null) as string | null,
      duration_min: duration,
      energy_kcal: energy,
      avg_hr: avgHrParsed.qty !== null ? Math.round(avgHrParsed.qty) : null,
      max_hr: maxHrParsed.qty !== null ? Math.round(maxHrParsed.qty) : null,
      distance_km: distance,
      source: (w.source ?? null) as string | null,
      raw: w,
    });
  }
  return rows;
}

// ─── Upsert helpers ─────────────────────────────────────────────────────────

async function upsertDailyMetrics(rows: DailyMetricRow[]) {
  if (rows.length === 0) return { upserted: 0 };

  const dates = rows.map((r) => r.date);
  const { data: existing, error: loadErr } = await supabaseAdmin
    .from('operator_daily_metrics')
    .select('*')
    .in('date', dates);
  if (loadErr) throw new Error(loadErr.message);

  const existingByDate = new Map<string, DailyMetricRow>();
  for (const row of (existing ?? []) as DailyMetricRow[]) {
    existingByDate.set(row.date, row);
  }

  const merged = rows.map((incoming) => {
    const prev = existingByDate.get(incoming.date);
    if (!prev) return { ...incoming, updated_at: new Date().toISOString() };
    const out: Record<string, unknown> = { date: incoming.date, updated_at: new Date().toISOString() };
    for (const key of Object.keys(incoming) as (keyof DailyMetricRow)[]) {
      if (key === 'date') continue;
      const next = incoming[key];
      const before = prev[key];
      out[key] = next !== null && next !== undefined ? next : before;
    }
    return out;
  });

  const { error } = await supabaseAdmin
    .from('operator_daily_metrics')
    .upsert(merged, { onConflict: 'date' });

  if (error) {
    // Columns added after the table was created are opt-in: the operator has to
    // run the migration. Until then, drop the unknown column and sync the rest
    // rather than failing the whole import over a field they may not use.
    const missing = OPTIONAL_COLUMNS.find((c) => error.message.includes(c));
    if (!missing) throw new Error(error.message);

    const stripped = merged.map((row) => {
      const rest = { ...(row as Record<string, unknown>) };
      delete rest[missing];
      return rest;
    });
    const retry = await supabaseAdmin
      .from('operator_daily_metrics')
      .upsert(stripped, { onConflict: 'date' });
    if (retry.error) throw new Error(retry.error.message);
    return { upserted: stripped.length, skippedColumn: missing };
  }

  return { upserted: merged.length };
}

async function upsertWorkouts(rows: WorkoutRow[]) {
  if (rows.length === 0) return { upserted: 0 };
  const { error } = await supabaseAdmin
    .from('operator_workouts')
    .upsert(rows, { onConflict: 'started_at,type' });
  if (error) throw new Error(error.message);
  return { upserted: rows.length };
}

async function syncBodyComposition(body: unknown) {
  const reading = normalisePayload(body);
  if (!reading) return { action: 'skipped' as const };
  return upsertFitnessReading({
    date: reading.date,
    weight: reading.weight,
    bmi: reading.bmi,
    bodyFat: reading.body_fat,
    water: reading.water,
    muscleMass: reading.muscle_mass,
    boneMass: reading.bone_mass,
  });
}

export async function POST(req: NextRequest) {
  if (!authed(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;

  try {
    const bodyComp = await syncBodyComposition(payload);
    const dailyRows = parseDailyMetrics(payload);
    const workoutRows = parseWorkouts(payload);
    const dailyResult = await upsertDailyMetrics(dailyRows);
    const workoutResult = await upsertWorkouts(workoutRows);
    // After the daily rows exist, so the meals have a row to sit on.
    const mealResult = await saveMeals(parseMeals(payload));

    // A lifting session just ended on the watch: pull its sets from Everfit once
    // this reply has gone, so the export is not kept waiting on Everfit.
    if (everfitConfigured() && workoutRows.some((w) => isLiftingWorkout(w.type, w.ended_at, w.started_at))) {
      after(async () => {
        const result = await syncEverfit({ days: 2 });
        console.log('[auto-sync] everfit', JSON.stringify(result));
      });
    }

    const anyData = bodyComp.action !== 'skipped' || dailyResult.upserted > 0 || workoutResult.upserted > 0;
    if (!anyData) {
      return NextResponse.json({ error: 'No recognisable metrics in payload' }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      body_composition: bodyComp,
      daily_metrics: { upserted: dailyResult.upserted, dates: dailyRows.map((r) => r.date) },
      workouts: { upserted: workoutResult.upserted },
      meals: mealResult,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'auto_sync_failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
