import type { HealthDay, Lift, WeighIn } from '../daily-log/data';

/**
 * The exploring tools: one day opened in full, any two measures set against each
 * other, the weight trend carried forward to the goal, and every lift's trend.
 *
 * All of it works on calendar dates as YYYY-MM-DD strings in UTC, the shape the
 * sources already arrive in, so a day means the same thing on every screen.
 */

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const toT = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
export const shiftDay = (d: string, n: number) => iso(toT(d) + n * DAY);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** Weigh-ins averaged per date: two readings on one morning are one day's weight. */
function weightByDate(weighIns: WeighIn[]): Map<string, number> {
  const acc = new Map<string, number[]>();
  for (const w of weighIns) {
    if (!(w.weight > 0)) continue;
    const d = w.date.slice(0, 10);
    acc.set(d, [...(acc.get(d) ?? []), w.weight]);
  }
  return new Map([...acc].map(([d, xs]) => [d, mean(xs) as number]));
}

/* ── measures ──────────────────────────────────────────────────────────── */

export type MeasureId =
  | 'calories' | 'protein' | 'carbs' | 'fat' | 'steps' | 'activeKcal' | 'exercise'
  | 'sleep' | 'restingHr' | 'hrv' | 'weight' | 'weightChange' | 'liftVolume';

export const MEASURES: Array<{ id: MeasureId; label: string; unit: string; decimals: number; per: number }> = [
  { id: 'calories', label: 'Calories eaten', unit: 'kcal', decimals: 0, per: 100 },
  { id: 'protein', label: 'Protein', unit: 'g', decimals: 0, per: 10 },
  { id: 'carbs', label: 'Carbohydrates', unit: 'g', decimals: 0, per: 10 },
  { id: 'fat', label: 'Fat', unit: 'g', decimals: 0, per: 10 },
  { id: 'steps', label: 'Steps', unit: 'steps', decimals: 0, per: 1000 },
  { id: 'activeKcal', label: 'Active calories', unit: 'kcal', decimals: 0, per: 100 },
  { id: 'exercise', label: 'Exercise minutes', unit: 'min', decimals: 0, per: 10 },
  { id: 'sleep', label: 'Sleep', unit: 'h', decimals: 1, per: 1 },
  { id: 'restingHr', label: 'Resting heart rate', unit: 'bpm', decimals: 0, per: 1 },
  { id: 'hrv', label: 'Heart rate variability', unit: 'ms', decimals: 0, per: 10 },
  { id: 'weight', label: 'Weight (7-day average)', unit: 'kg', decimals: 1, per: 1 },
  { id: 'weightChange', label: 'Weight change over the next week', unit: 'kg', decimals: 2, per: 1 },
  { id: 'liftVolume', label: 'Lifting volume', unit: 'kg', decimals: 0, per: 1000 },
];

export const measureOf = (id: MeasureId) => MEASURES.find((m) => m.id === id) ?? MEASURES[0];

type Row = Partial<Record<MeasureId, number>>;

/**
 * Every measure for every date that has any of them.
 *
 * Weight is smoothed over a week either side of the day, because a single
 * morning's reading carries a kilogram of water and that noise would swamp any
 * relationship worth seeing. A missing value stays missing rather than zero: a day
 * the watch was off did not take zero steps.
 */
export function dailyTable(days: HealthDay[], weighIns: WeighIn[], lifts: Lift[]): Map<string, Row> {
  const table = new Map<string, Row>();
  const row = (d: string) => {
    const k = d.slice(0, 10);
    if (!table.has(k)) table.set(k, {});
    return table.get(k) as Row;
  };
  const put = (r: Row, id: MeasureId, v: number | null | undefined) => {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) r[id] = v;
  };

  for (const h of days) {
    const r = row(h.date);
    put(r, 'calories', h.nutrition.dietaryEnergyKcal);
    put(r, 'protein', h.nutrition.proteinG);
    put(r, 'carbs', h.nutrition.carbsG);
    put(r, 'fat', h.nutrition.fatG);
    put(r, 'steps', h.activity.steps);
    put(r, 'activeKcal', h.activity.activeEnergyKcal);
    put(r, 'exercise', h.activity.exerciseMinutes);
    put(r, 'sleep', h.sleep.totalMin ? h.sleep.totalMin / 60 : null);
    put(r, 'restingHr', h.heart.restingHr);
    put(r, 'hrv', h.heart.hrvMs);
  }

  for (const l of lifts) {
    const r = row(l.performedOn);
    if (l.volumeKg > 0) r.liftVolume = (r.liftVolume ?? 0) + l.volumeKg;
  }

  const wt = weightByDate(weighIns);
  const smooth = (d: string) => {
    const xs: number[] = [];
    for (let i = -3; i <= 3; i++) {
      const v = wt.get(shiftDay(d, i));
      if (v !== undefined) xs.push(v);
    }
    return xs.length >= 2 ? (mean(xs) as number) : null;
  };
  const dates = new Set([...table.keys(), ...wt.keys()]);
  for (const d of dates) {
    const now = smooth(d);
    if (now === null) continue;
    const r = row(d);
    r.weight = now;
    const next = smooth(shiftDay(d, 7));
    if (next !== null) r.weightChange = next - now;
  }
  return table;
}

/* ── comparing two measures ────────────────────────────────────────────── */

export type ComparePoint = { key: string; date: string; label: string; x: number; y: number };

export type Comparison = {
  points: ComparePoint[];
  n: number;
  r: number | null;
  slope: number | null;
  intercept: number | null;
  strength: 'none' | 'weak' | 'moderate' | 'strong' | null;
  read: string;
  caveat: string | null;
};

function fit(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = mean(xs) as number;
  const my = mean(ys) as number;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r: sxy / Math.sqrt(sxx * syy), sxx, mx };
}

const fmt = (v: number, d: number) =>
  v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });

/**
 * X against Y, a day or a week at a time, with Y read some days or weeks later.
 *
 * Weeks average both measures over Monday–Sunday first, which is usually the
 * honest grain for food against weight. The read is written in the measures' own
 * units and never claims a cause.
 */
export function compare(
  table: Map<string, Row>,
  xId: MeasureId,
  yId: MeasureId,
  opts: { grain: 'day' | 'week'; lag: number; sinceDays: number; today: string },
): Comparison {
  const since = shiftDay(opts.today, -opts.sinceDays);
  const xm = measureOf(xId);
  const ym = measureOf(yId);

  let points: ComparePoint[] = [];
  if (opts.grain === 'day') {
    for (const [d, r] of table) {
      if (d < since || d > opts.today) continue;
      const x = r[xId];
      const y = table.get(shiftDay(d, opts.lag))?.[yId];
      if (x === undefined || y === undefined) continue;
      points.push({
        key: d, date: d, x, y,
        label: new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
      });
    }
  } else {
    const weekOf = (d: string) => shiftDay(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7));
    const weeks = new Map<string, { xs: number[]; ys: number[] }>();
    for (const [d, r] of table) {
      if (d < since || d > opts.today) continue;
      const w = weekOf(d);
      if (!weeks.has(w)) weeks.set(w, { xs: [], ys: [] });
      const v = r[xId];
      if (v !== undefined) weeks.get(w)!.xs.push(v);
    }
    for (const [w, acc] of weeks) {
      const yWeek = shiftDay(w, 7 * opts.lag);
      const ys: number[] = [];
      for (let i = 0; i < 7; i++) {
        const v = table.get(shiftDay(yWeek, i))?.[yId];
        if (v !== undefined) ys.push(v);
      }
      // Three days is the least a week's average can stand on.
      if (acc.xs.length < 3 || ys.length < 3) continue;
      points.push({
        key: w, date: w, x: mean(acc.xs) as number, y: mean(ys) as number,
        label: `w/c ${new Date(`${w}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`,
      });
    }
  }
  points = points.sort((a, b) => a.date.localeCompare(b.date));

  const n = points.length;
  const unitWord = opts.grain === 'day' ? 'day' : 'week';
  const empty: Comparison = { points, n, r: null, slope: null, intercept: null, strength: null, read: '', caveat: null };
  if (xId === yId) return { ...empty, read: 'Pick two different measures.' };
  if (n < 6) {
    return {
      ...empty,
      read: `Only ${n} ${unitWord}${n === 1 ? '' : 's'} have both ${xm.label.toLowerCase()} and ${ym.label.toLowerCase()} logged, which is too few to read anything from. Widen the window or switch to days.`,
    };
  }
  const f = fit(points.map((p) => p.x), points.map((p) => p.y));
  if (!f) return { ...empty, read: 'One of the two measures never changes in this window, so there is nothing to compare.' };

  const a = Math.abs(f.r);
  const strength = a < 0.1 ? 'none' : a < 0.3 ? 'weak' : a < 0.5 ? 'moderate' : 'strong';
  // "Weight change over the next week" already says when it is read; other measures need the timing.
  const when = opts.lag > 0
    ? ` ${opts.lag} ${unitWord}${opts.lag === 1 ? '' : 's'} later`
    : yId === 'weightChange' ? '' : ` on the same ${unitWord}`;
  const step = xm.per;
  const effect = f.slope * step;
  const read = strength === 'none'
    ? `No real link: across ${n} ${unitWord}s, ${xm.label.toLowerCase()} says almost nothing about ${ym.label.toLowerCase()}${when}.`
    : `A ${strength} ${f.r > 0 ? 'positive' : 'negative'} link across ${n} ${unitWord}s. Each extra ${fmt(step, 0)} ${xm.unit} of ${xm.label.toLowerCase()} has gone with ${effect >= 0 ? '+' : '−'}${fmt(Math.abs(effect), Math.max(ym.decimals, Math.abs(effect) < 1 ? 2 : 0))} ${ym.unit} of ${ym.label.toLowerCase()}${when}.`;

  const caveat = n < 15
    ? `Only ${n} points, so treat this as a hint rather than a pattern.`
    : 'This shows the two moving together, not that one causes the other.';

  return { points, n, r: f.r, slope: f.slope, intercept: f.intercept, strength, read, caveat };
}

/* ── the goal forecast ─────────────────────────────────────────────────── */

export type Forecast = {
  ok: boolean;
  note: string;
  history: Array<{ date: string; weight: number }>;
  fitFrom: string | null;
  today: string;
  nowKg: number | null;
  goalKg: number;
  measuredKgWk: number | null;
  adjustedKgWk: number | null;
  plannedKgWk: number;
  eta: string | null;
  etaEarly: string | null;
  etaLate: string | null;
  plannedEta: string | null;
  /** The extra (negative = fewer) daily calories that would land the goal at the planned pace. */
  kcalForPlan: number | null;
};

const KCAL_PER_KG = 7700;

/**
 * The last four weeks' trend carried forward, with what-if adjustments.
 *
 * The trend is a straight line through the last 28 days of weigh-ins. A daily
 * calorie change moves it by that energy over 7,700 kcal a kilogram; extra steps
 * by roughly half a calorie per step per hundred kilograms of bodyweight. The
 * likely range is the line's own uncertainty, so a scattered month shows a wide
 * window rather than a confident date.
 */
export function forecast(
  weighIns: WeighIn[],
  opts: { today: string; goalKg: number; plannedKgWk: number; kcalDelta: number; stepsDelta: number },
): Forecast {
  const wt = weightByDate(weighIns);
  const history = [...wt]
    .filter(([d]) => d >= shiftDay(opts.today, -120) && d <= opts.today)
    .map(([date, weight]) => ({ date, weight }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const base: Forecast = {
    ok: false, note: '', history, fitFrom: null, today: opts.today, nowKg: null,
    goalKg: opts.goalKg, measuredKgWk: null, adjustedKgWk: null, plannedKgWk: opts.plannedKgWk,
    eta: null, etaEarly: null, etaLate: null, plannedEta: null, kcalForPlan: null,
  };

  let window = 28;
  let pts = history.filter((p) => p.date >= shiftDay(opts.today, -window));
  if (pts.length < 6) { window = 56; pts = history.filter((p) => p.date >= shiftDay(opts.today, -window)); }
  if (pts.length < 6) {
    return { ...base, note: 'Fewer than six weigh-ins in the last eight weeks, so there is no trend to carry forward yet.' };
  }

  const t0 = toT(opts.today);
  const xs = pts.map((p) => (toT(p.date) - t0) / DAY);
  const ys = pts.map((p) => p.weight);
  const f = fit(xs, ys);
  if (!f) return { ...base, note: 'Weight has not changed at all across the window, so there is no trend to read.' };

  const res = xs.map((x, i) => ys[i] - (f.intercept + f.slope * x));
  const se = Math.sqrt(res.reduce((a, r) => a + r * r, 0) / Math.max(1, xs.length - 2) / f.sxx);
  const nowKg = f.intercept;
  const stepKcal = 0.0005 * nowKg;
  const adjust = (opts.kcalDelta - opts.stepsDelta * stepKcal) / KCAL_PER_KG;
  const slope = f.slope + adjust;

  const toGoal = opts.goalKg - nowKg;
  const etaFor = (s: number) => {
    if (toGoal === 0) return opts.today;
    if (Math.sign(s) !== Math.sign(toGoal) || Math.abs(s) < 1e-4) return null;
    const days = toGoal / s;
    return days > 3650 ? null : shiftDay(opts.today, Math.round(days));
  };
  const plannedSlope = (Math.sign(toGoal) * opts.plannedKgWk) / 7;
  // Energy per day needed to move from the measured slope to the planned one.
  const kcalForPlan = Math.round(((plannedSlope - f.slope) * KCAL_PER_KG) / 10) * 10;

  return {
    ...base,
    ok: true,
    fitFrom: pts[0].date,
    nowKg,
    measuredKgWk: f.slope * 7,
    adjustedKgWk: slope * 7,
    eta: etaFor(slope),
    // A faster slope arrives earlier whichever direction the goal is in.
    etaEarly: etaFor(slope + Math.sign(toGoal) * se),
    etaLate: etaFor(slope - Math.sign(toGoal) * se),
    plannedEta: etaFor(plannedSlope),
    kcalForPlan,
    note: `Trend from ${pts.length} weigh-ins over the last ${window} days.`,
  };
}

/* ── every lift's trend ────────────────────────────────────────────────── */

export type LiftStatus = 'progressing' | 'stalled' | 'resting' | 'new';

export type LiftTrend = {
  key: string;
  exercise: string;
  sessions: Array<{ date: string; e1rm: number; topKg: number; topReps: number; volume: number; pr: boolean; gain: number }>;
  bestE1rm: number;
  bestDate: string;
  latestE1rm: number;
  lastDate: string;
  change4w: number | null;
  /** The most recent session that set a new best, if it was in the last fortnight. */
  recentPr: { date: string; topKg: number; topReps: number; e1rm: number; gain: number } | null;
  status: LiftStatus;
  why: string;
  next: string;
};

const round = (v: number, step: number) => Math.round(v / step) * step;
/** A load as people say it: "90 kg", "32.5 kg". */
const kg = (v: number) => `${fmt(v, v % 1 ? 1 : 0)} kg`;

export function liftTrends(lifts: Lift[], today: string): LiftTrend[] {
  const byName = new Map<string, { name: string; days: Map<string, Lift[]> }>();
  for (const l of lifts) {
    if (!(l.e1rmKg > 0)) continue; // timed holds and bodyweight-only work have no load to trend
    const key = l.exercise.trim().toLowerCase();
    if (!byName.has(key)) byName.set(key, { name: l.exercise.trim(), days: new Map() });
    const d = l.performedOn.slice(0, 10);
    const days = byName.get(key)!.days;
    days.set(d, [...(days.get(d) ?? []), l]);
  }

  const out: LiftTrend[] = [];
  for (const [key, { name, days }] of byName) {
    const sessions = [...days].map(([date, ls]) => {
      const top = ls.flatMap((l) => l.sets).sort((a, b) => b.weightKg - a.weightKg || b.reps - a.reps)[0];
      return {
        date,
        e1rm: Math.max(...ls.map((l) => l.e1rmKg)),
        topKg: top?.weightKg ?? 0,
        topReps: top?.reps ?? 0,
        volume: ls.reduce((a, l) => a + l.volumeKg, 0),
      };
    }).sort((a, b) => a.date.localeCompare(b.date)).map((x) => ({ ...x, pr: false, gain: 0 }));

    // A PR beats every earlier session of the same lift. The first log has nothing to beat.
    let running = 0;
    sessions.forEach((x, i) => {
      if (i > 0 && x.e1rm > running + 0.05) { x.pr = true; x.gain = x.e1rm - running; }
      running = Math.max(running, x.e1rm);
    });
    const lastPr = [...sessions].reverse().find((x) => x.pr) ?? null;

    const best = sessions.reduce((a, b) => (b.e1rm > a.e1rm ? b : a));
    const last = sessions[sessions.length - 1];
    const ago = (d: string) => Math.round((toT(today) - toT(d)) / DAY);
    // The nearest session three to eight weeks before the latest one: about a month of change.
    const gap = (s: { date: string }) => (toT(last.date) - toT(s.date)) / DAY;
    const earlier = sessions.filter((s) => gap(s) >= 21 && gap(s) <= 56).pop() ?? null;
    const change4w = earlier ? (last.e1rm - earlier.e1rm) / earlier.e1rm : null;
    const sinceBest = sessions.filter((s) => s.date > best.date).length;

    let status: LiftStatus;
    let why: string;
    let next: string;
    const plusReps = `${kg(last.topKg)} × ${last.topReps + 1}`;
    const heavier = round(last.topKg * 1.05, 0.5);
    const plusLoad = `${kg(heavier > last.topKg ? heavier : last.topKg + 2.5)} × ${Math.max(5, last.topReps - 3)}`;

    if (sessions.length < 3) {
      status = 'new';
      why = `${sessions.length} session${sessions.length === 1 ? '' : 's'} logged — three are needed to read a trend.`;
      next = last.topReps >= 10 ? `Try ${plusLoad}.` : `Try ${plusReps}.`;
    } else if (ago(last.date) > 21) {
      status = 'resting';
      why = `Not trained for ${Math.round(ago(last.date) / 7)} weeks.`;
      next = `Restart a little lighter: ${kg(round(last.topKg * 0.9, 0.5))} × ${last.topReps}, then build back.`;
    } else if (sinceBest >= 3 && ago(best.date) > 21) {
      status = 'stalled';
      why = `No new best in ${sinceBest} sessions since ${new Date(`${best.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}.`;
      next = `Change the stimulus: drop to ${kg(round(best.topKg * 0.9, 0.5))} for more reps for two weeks, or add a set.`;
    } else {
      status = 'progressing';
      why = sinceBest === 0 ? 'Best effort was the most recent session.' : `Within ${sinceBest} session${sinceBest === 1 ? '' : 's'} of a new best.`;
      next = last.topReps >= 10 ? `Add load: ${plusLoad}.` : `Add a rep: ${plusReps}.`;
    }

    out.push({
      key, exercise: name, sessions, bestE1rm: best.e1rm, bestDate: best.date,
      latestE1rm: last.e1rm, lastDate: last.date, change4w, status, why, next,
      recentPr: lastPr && ago(lastPr.date) <= 14
        ? { date: lastPr.date, topKg: lastPr.topKg, topReps: lastPr.topReps, e1rm: lastPr.e1rm, gain: lastPr.gain }
        : null,
    });
  }
  const order: Record<LiftStatus, number> = { stalled: 0, progressing: 1, new: 2, resting: 3 };
  return out.sort((a, b) => order[a.status] - order[b.status] || b.lastDate.localeCompare(a.lastDate));
}
