import type { HealthDay, Workout } from '../daily-log/data';
import { energyDays } from './energy';
import { JOURNEY } from './targets';

/**
 * The calorie deficit, day by day and added up.
 *
 * Burned is the same figure the Nutrition screen uses: Apple Health's basal
 * energy, plus active energy, plus the cost of digesting what was eaten. The
 * deficit is burned minus eaten, so a positive number is a deficit and a
 * negative one a surplus.
 *
 * A day only counts when food was logged. Without it the "deficit" would be the
 * whole day's burn, and one forgotten log would read as a 2,000 kcal triumph.
 * When the watch sent no basal energy, a modelled resting burn stands in for it
 * and the day is marked as estimated. Today is counted as it stands: both sides
 * keep rising until midnight, so it is labelled "so far".
 */

const KCAL_PER_KG = 7700;
const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const nf = (n: number) => Math.round(n).toLocaleString('en-GB');
const kgOf = (kcal: number) => kcal / KCAL_PER_KG;
const fmtDay = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export type DeficitDay = {
  date: string;
  label: string;
  eaten: number | null;
  burned: number | null;
  /** Burned minus eaten: positive is a deficit. Null when the day can't be counted. */
  deficit: number | null;
  /** Today, still filling in. */
  partial: boolean;
  /** Basal burn was modelled rather than measured. */
  estimated: boolean;
  bmr: number | null;
  active: number | null;
  digestion: number | null;
};

export type DeficitRow = { key: string; label: string; eaten: string; burned: string; deficit: number | null; note: string };

export type DeficitView = {
  /** "today", "this week so far", … */
  periodLabel: string;
  total: number | null;
  /** "1,240 kcal deficit" or "300 kcal surplus". */
  totalLabel: string;
  kgLabel: string;
  avgLabel: string | null;
  direction: 'deficit' | 'surplus' | 'none';
  /** One row per day (Day, Week, Month) or per month (Year), newest first. */
  rows: DeficitRow[];
  /** The largest absolute deficit among the rows, for bar widths. */
  scale: number;
  /** Today's sum written out, for the Day view. */
  sum: string | null;
  sinceLabel: string | null;
  note: string;
};

export function deficitDays(days: HealthDay[], workouts: Workout[], bmrEstimate: number | null, now: Date): DeficitDay[] {
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const dayShare = (now.getHours() * 60 + now.getMinutes()) / (24 * 60);
  return energyDays(days, workouts).map((e) => {
    const partial = e.date === todayIso;
    const active = e.neat === null && e.eat === null ? null : (e.neat ?? 0) + (e.eat ?? 0);
    let bmr = e.bmr;
    let estimated = false;
    if (bmr === null && active !== null && bmrEstimate) {
      // A modelled whole-day resting burn, pro-rated for a day still in progress.
      bmr = bmrEstimate * (partial ? dayShare : 1);
      estimated = true;
    }
    const burned = bmr === null || active === null ? null : bmr + active + (e.tef ?? 0);
    const eaten = e.inKcal !== null && e.inKcal > 0 ? e.inKcal : null;
    return {
      date: e.date,
      label: fmtDay(e.date),
      eaten,
      burned,
      deficit: eaten !== null && burned !== null ? burned - eaten : null,
      partial,
      estimated,
      bmr,
      active,
      digestion: e.tef,
    };
  });
}

const describe = (n: number) => `${nf(Math.abs(n))} kcal ${n >= 0 ? 'deficit' : 'surplus'}`;
const kgPhrase = (n: number) =>
  `≈ ${Math.abs(kgOf(n)).toFixed(2)} kg of fat ${n >= 0 ? 'lost' : 'gained'}, at 7,700 kcal a kilo`;

export function buildDeficit(
  all: DeficitDay[],
  period: string,
  window: { from: number; to: number },
  periodLabel: string,
): DeficitView {
  const inWindow = all.filter((d) => {
    const t = Date.parse(`${d.date}T00:00:00Z`);
    return t >= window.from && t < window.to + DAY;
  });
  const counted = inWindow.filter((d) => d.deficit !== null);
  const total = counted.length ? counted.reduce((a, d) => a + (d.deficit ?? 0), 0) : null;
  const noFood = inWindow.filter((d) => d.eaten === null).length;
  const noBurn = inWindow.filter((d) => d.eaten !== null && d.burned === null).length;
  const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;

  let rows: DeficitRow[];
  if (period === 'Year') {
    // A row a month, so a year stays readable.
    const byMonth = new Map<string, DeficitDay[]>();
    for (const d of inWindow) {
      const k = d.date.slice(0, 7);
      byMonth.set(k, [...(byMonth.get(k) ?? []), d]);
    }
    rows = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, ds]) => {
      const c = ds.filter((d) => d.deficit !== null);
      const sum = (f: (d: DeficitDay) => number | null) => c.reduce((a, d) => a + (f(d) ?? 0), 0);
      return {
        key: k,
        label: `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`,
        eaten: c.length ? nf(sum((d) => d.eaten)) : '—',
        burned: c.length ? nf(sum((d) => d.burned)) : '—',
        deficit: c.length ? sum((d) => d.deficit) : null,
        note: `${c.length} of ${ds.length} days logged`,
      };
    });
  } else {
    rows = inWindow.map((d) => ({
      key: d.date,
      label: d.label,
      eaten: d.eaten === null ? '—' : nf(d.eaten),
      burned: d.burned === null ? '—' : nf(d.burned),
      deficit: d.deficit,
      note: d.deficit === null
        ? d.eaten === null ? 'no food logged' : 'no burn synced'
        : [d.partial && 'so far', d.estimated && 'resting burn estimated'].filter(Boolean).join(' · '),
    }));
  }
  // Newest first: today is what you came to see.
  rows.reverse();
  const scale = Math.max(1, ...rows.map((r) => Math.abs(r.deficit ?? 0)));

  const today = inWindow.find((d) => d.partial) ?? null;
  const sum = period === 'Day' && today && today.burned !== null && today.eaten !== null
    ? `Burned ${nf(today.burned)} (resting ${nf(today.bmr ?? 0)}${today.estimated ? ', estimated' : ''} + active ${nf(today.active ?? 0)} + digestion ${nf(today.digestion ?? 0)}) − eaten ${nf(today.eaten)} = ${describe(today.deficit ?? 0)}${today.partial ? ' so far' : ''}.`
    : null;

  // The running total since this attempt began.
  const since = all.filter((d) => d.date >= JOURNEY.startDate && d.deficit !== null);
  const sinceTotal = since.reduce((a, d) => a + (d.deficit ?? 0), 0);
  const start = new Date(`${JOURNEY.startDate}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const sinceLabel = since.length
    ? `Since ${start}: ${describe(sinceTotal)} over ${since.length} logged days, ${kgPhrase(sinceTotal)}.`
    : null;

  return {
    periodLabel,
    total,
    totalLabel: total === null ? 'Nothing to count yet' : describe(total),
    kgLabel: total === null ? '' : kgPhrase(total),
    avgLabel: total !== null && counted.length > 1
      ? `${describe(total / counted.length)} a day on average`
      : null,
    direction: total === null ? 'none' : total >= 0 ? 'deficit' : 'surplus',
    rows,
    scale,
    sum,
    sinceLabel,
    note: [
      noFood > 0 && `${days(noFood)} left out with no food logged, so there's no honest deficit to count.`,
      noBurn > 0 && `${days(noBurn)} left out because the watch hadn't synced the burn.`,
      inWindow.some((d) => d.estimated && d.deficit !== null) && 'Where the watch sent no resting burn, a modelled one stands in.',
    ].filter(Boolean).join(' '),
  };
}
