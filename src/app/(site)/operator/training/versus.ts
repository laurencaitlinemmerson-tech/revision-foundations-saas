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
