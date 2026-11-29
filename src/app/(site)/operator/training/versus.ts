import type { DayEntry, PeerPayload } from '@/lib/peer/contract';

/**
 * Head to head over the published fortnight, rather than today alone.
 *
 * Both sides publish the same daily entries, so the days line up by date. Each
 * measure knows which direction is better, which keeps "winning" honest: more
 * steps, protein and sleep win; for net calories the bigger deficit wins.
 */

export type VersusMetric = 'steps' | 'caloriesIn' | 'net' | 'proteinG' | 'sleep';

export const VERSUS_METRICS: Array<{ id: VersusMetric; label: string; unit: string; better: 'high' | 'low' | null; decimals: number }> = [
  { id: 'steps', label: 'Steps', unit: 'steps', better: 'high', decimals: 0 },
  { id: 'net', label: 'Net calories', unit: 'kcal', better: 'low', decimals: 0 },
  { id: 'caloriesIn', label: 'Calories eaten', unit: 'kcal', better: null, decimals: 0 },
  { id: 'proteinG', label: 'Protein', unit: 'g', better: 'high', decimals: 0 },
  { id: 'sleep', label: 'Sleep', unit: 'h', better: 'high', decimals: 1 },
];

const valueOf = (d: DayEntry | undefined, m: VersusMetric): number | null => {
  if (!d) return null;
  const v = m === 'sleep' ? (d.sleepMinutes ? d.sleepMinutes / 60 : null) : d[m];
  return typeof v === 'number' && Number.isFinite(v) && (m === 'net' || v > 0) ? v : null;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export type VersusDay = { date: string; label: string; you: number | null; them: number | null; winner: 'you' | 'them' | null };

export type VersusRow = {
  id: VersusMetric;
  label: string;
  unit: string;
  decimals: number;
  better: 'high' | 'low' | null;
  youAvg: number | null;
  themAvg: number | null;
  youWins: number;
  themWins: number;
  leader: 'you' | 'them' | null;
  days: VersusDay[];
};

export type Versus = {
  ok: boolean;
  youName: string;
  themName: string;
  rows: VersusRow[];
  race: Array<{ date: string; label: string; you: number | null; them: number | null }>;
};

export function buildVersus(you: PeerPayload | null, them: PeerPayload | null): Versus {
  const youName = you?.athlete ?? 'You';
  const themName = them?.athlete ?? 'Them';
  if (!you?.days?.length || !them?.days?.length) return { ok: false, youName, themName, rows: [], race: [] };

  const yBy = new Map(you.days.map((d) => [d.day.slice(0, 10), d]));
  const tBy = new Map(them.days.map((d) => [d.day.slice(0, 10), d]));
  const dates = [...new Set([...yBy.keys(), ...tBy.keys()])].sort().slice(-14);
  const label = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'narrow', day: 'numeric', timeZone: 'UTC' });

  const rows: VersusRow[] = VERSUS_METRICS.map((m) => {
    const days: VersusDay[] = dates.map((date) => {
      const y = valueOf(yBy.get(date), m.id);
      const t = valueOf(tBy.get(date), m.id);
      const winner = y === null || t === null || m.better === null || y === t
        ? null
        : (m.better === 'high' ? y > t : y < t) ? 'you' : 'them';
      return { date, label: label(date), you: y, them: t, winner };
    });
    const youAvg = mean(days.map((d) => d.you).filter((v): v is number => v !== null));
    const themAvg = mean(days.map((d) => d.them).filter((v): v is number => v !== null));
    const youWins = days.filter((d) => d.winner === 'you').length;
    const themWins = days.filter((d) => d.winner === 'them').length;
    const leader = m.better === null || youAvg === null || themAvg === null || youAvg === themAvg
      ? null
      : (m.better === 'high' ? youAvg > themAvg : youAvg < themAvg) ? 'you' : 'them';
    return { ...m, youAvg, themAvg, youWins, themWins, leader, days };
  });

  // This week's steps, added up day by day, Monday first.
  const last = dates[dates.length - 1];
  const dow = (new Date(`${last}T12:00:00Z`).getUTCDay() + 6) % 7;
  const week = dates.slice(-(dow + 1));
  let ys = 0, ts = 0;
  const race = week.map((date) => {
    const y = valueOf(yBy.get(date), 'steps');
    const t = valueOf(tBy.get(date), 'steps');
    ys += y ?? 0; ts += t ?? 0;
    return {
      date,
      label: new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }),
      you: y === null && ys === 0 ? null : ys,
      them: t === null && ts === 0 ? null : ts,
    };
  });

  return { ok: true, youName, themName, rows, race };
}

/* ── the tale of the tape: one card, both sides, the chosen day ────────── */

type Side = {
  name: string;
  initial: string;
  avatarUrl: string | null;
  weightKg: number | null;
  startKg: number | null;
  goalKg: number | null;
  goalPct: number | null;
  toGoKg: number | null;
  heightCm: number | null;
  bodyFat: number | null;
  proteinTarget: number | null;
  updatedAt: string | null;
};

export type TapeRow = {
  key: string;
  label: string;
  unit: string;
  decimals: number;
  you: number | null;
  them: number | null;
  winner: 'you' | 'them' | null;
  /** Seven days ending on the chosen day, oldest first, for each side. */
  youSpark: Array<number | null>;
  themSpark: Array<number | null>;
  /** A target to read the value against, per side, when there is one. */
  youTarget?: number | null;
  themTarget?: number | null;
};

export type Tape = {
  ok: boolean;
  you: Side | null;
  them: Side | null;
  day: TapeRow[];
  week: TapeRow[];
};

const sideOf = (p: PeerPayload | null): Side | null => p && ({
  name: p.athlete,
  initial: p.athlete.slice(0, 1).toUpperCase(),
  avatarUrl: p.avatarUrl,
  weightKg: p.weightKg,
  startKg: p.goal.startKg,
  goalKg: p.goal.goalKg,
  goalPct: p.goal.pct,
  toGoKg: p.goal.toGoKg,
  heightCm: p.heightCm,
  bodyFat: p.bodyFat,
  proteinTarget: p.targets.proteinG,
  updatedAt: p.updatedAt ? p.updatedAt.slice(11, 16) : null,
});

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const better = (a: number | null, b: number | null, dir: 'high' | 'low' | null): 'you' | 'them' | null =>
  a === null || b === null || dir === null || a === b ? null : (dir === 'high' ? a > b : a < b) ? 'you' : 'them';

export function buildTape(you: PeerPayload | null, them: PeerPayload | null, dayOffset: number): Tape {
  if (!you) return { ok: false, you: null, them: null, day: [], week: [] };
  // days[0] is today; the offset walks back through the published fortnight.
  const at = (p: PeerPayload | null, i: number) => p?.days?.[i] ?? (i === 0 && p ? { ...p.today, day: '' } as DayEntry : null);
  const spark = (p: PeerPayload | null, f: (d: DayEntry) => number | null) =>
    Array.from({ length: 7 }, (_, i) => { const d = at(p, dayOffset + 6 - i); return d ? f(d) : null; });

  const dayDefs: Array<[string, string, string, number, 'high' | 'low' | null, (d: DayEntry) => number | null]> = [
    ['steps', 'Steps', '', 0, 'high', (d) => num(d.steps)],
    ['caloriesIn', 'Calories in', 'kcal', 0, null, (d) => num(d.caloriesIn) || null],
    ['caloriesOut', 'Calories out', 'kcal', 0, 'high', (d) => num(d.caloriesOut) || null],
    ['net', 'Net', 'kcal', 0, 'low', (d) => num(d.net)],
    ['proteinG', 'Protein', 'g', 0, 'high', (d) => num(d.proteinG) || null],
    ['carbsG', 'Carbs', 'g', 0, null, (d) => num(d.carbsG) || null],
    ['fatG', 'Fat', 'g', 0, null, (d) => num(d.fatG) || null],
    ['sleep', 'Sleep', 'h', 1, 'high', (d) => (d.sleepMinutes ? d.sleepMinutes / 60 : null)],
  ];
  const yd = at(you, dayOffset);
  const td = at(them, dayOffset);
  const day: TapeRow[] = dayDefs.map(([key, label, unit, decimals, dir, f]) => {
    const a = yd ? f(yd) : null;
    const b = td ? f(td) : null;
    return {
      key, label, unit, decimals, you: a, them: b, winner: better(a, b, dir),
      youSpark: spark(you, f), themSpark: spark(them, f),
      ...(key === 'proteinG' ? { youTarget: you.targets.proteinG, themTarget: them?.targets.proteinG ?? null } : {}),
    };
  });

  const wk = (p: PeerPayload | null) => p?.weekTotals ?? null;
  const weekDefs: Array<[string, string, string, (w: PeerPayload['weekTotals']) => number | null]> = [
    ['wSteps', 'Steps this week', '', (w) => num(w.steps)],
    ['wGym', 'Gym sessions', '', (w) => num(w.gymSessions)],
    ['wRuns', 'Runs', '', (w) => num(w.runs)],
    ['wSleep', 'Nights of 7h+', '', (w) => num(w.sleepNights7h)],
    ['wProtein', 'Protein this week', 'g', (w) => num(w.proteinG)],
  ];
  const week: TapeRow[] = weekDefs.map(([key, label, unit, f]) => {
    const yw = wk(you); const tw = wk(them);
    const a = yw ? f(yw) : null; const b = tw ? f(tw) : null;
    return { key, label, unit, decimals: 0, you: a, them: b, winner: better(a, b, 'high'), youSpark: [], themSpark: [] };
  });

  return { ok: true, you: sideOf(you), them: sideOf(them), day, week };
}
