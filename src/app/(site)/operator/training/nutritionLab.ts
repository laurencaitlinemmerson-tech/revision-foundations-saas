import type { HealthDay, WeighIn } from '../daily-log/data';

/**
 * The Nutrition tab's numbers: every logged day in a window, its macros and
 * energy balance, how the weeks compare, and when meals happen.
 *
 * A day counts as logged when it has calories in. Averages are taken over
 * logged days only, so a day MyFitnessPal never saw does not drag the average
 * towards zero. Dates are UK calendar days, as stored.
 */

const DAY = 86_400_000;
const KCAL_PER_KG = 7700;
const TZ = 'Europe/London';

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const toT = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const pos = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

export type NutritionTargets = { kcal: number; proteinG: number; fibreG: number; sugarG: number; waterL: number };

export type NutritionDay = {
  date: string;
  logged: boolean;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fibreG: number | null;
  sugarG: number | null;
  waterL: number | null;
  outKcal: number | null;
  net: number | null;
  proteinPerKg: number | null;
  proteinHit: boolean;
  kcalOnTarget: boolean;
};

export type NutritionWeek = {
  start: string;
  label: string;
  logged: number;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fibreG: number | null;
  net: number | null;
  proteinHits: number;
};

export type MealStats = {
  daysWithMeals: number;
  mealsPerDay: number | null;
  firstMeal: string | null;
  lastMeal: string | null;
  windowHours: number | null;
  buckets: Array<{ label: string; kcal: number; share: number }>;
  byHour: number[];
  recent: Array<{ date: string; meals: Array<{ minutes: number; time: string; kcal: number; name: string }> }>;
};

export type NutritionLab = {
  windowDays: number;
  days: NutritionDay[];
  logged: number;
  avg: { kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null; fibreG: number | null; sugarG: number | null; waterL: number | null; net: number | null; proteinPerKg: number | null };
  split: { protein: number; carbs: number; fat: number } | null;
  proteinHitDays: number;
  proteinStreak: number;
  kcalOnTargetDays: number;
  impliedKgPerWeek: number | null;
  bestProtein: NutritionDay | null;
  highestKcal: NutritionDay | null;
  weeks: NutritionWeek[];
  meals: MealStats;
};

/** Minutes after midnight, UK time, for a stored meal timestamp. */
function ukMinutes(at: string): number | null {
  const t = new Date(at.replace(' ', 'T').replace(/ ([+-]\d{2})(\d{2})$/, '$1:$2'));
  if (!Number.isFinite(t.getTime())) return null;
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false })
    .format(t).split(':').map(Number);
  return h * 60 + m;
}
const hhmm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.round(mins % 60)).padStart(2, '0')}`;

export function buildNutritionLab(
  days: HealthDay[],
  weighIns: WeighIn[],
  targets: NutritionTargets,
  windowDays: number,
  today: string,
): NutritionLab {
  const byDate = new Map(days.map((d) => [d.date.slice(0, 10), d]));
  const weights = weighIns.filter((w) => w.weight > 0).sort((a, b) => a.date.localeCompare(b.date));
  const weightOn = (d: string) => {
    let w: number | null = null;
    for (const x of weights) { if (x.date.slice(0, 10) <= d) w = x.weight; else break; }
    return w ?? weights[0]?.weight ?? null;
  };

  const start = toT(today) - (windowDays - 1) * DAY;
  const list: NutritionDay[] = [];
  for (let t = start; t <= toT(today); t += DAY) {
    const date = iso(t);
    const h = byDate.get(date);
    const n = h?.nutrition;
    const kcal = pos(n?.dietaryEnergyKcal);
    const active = h?.activity.activeEnergyKcal ?? null;
    const basal = h?.activity.basalEnergyKcal ?? null;
    const outKcal = active !== null && basal !== null && active + basal > 0 ? Math.round(active + basal) : null;
    const proteinG = pos(n?.proteinG);
    const kg = weightOn(date);
    list.push({
      date,
      logged: kcal !== null,
      kcal: kcal === null ? null : Math.round(kcal),
      proteinG,
      carbsG: pos(n?.carbsG),
      fatG: pos(n?.fatG),
      fibreG: pos(n?.fiberG),
      sugarG: pos(n?.sugarG),
      waterL: n?.waterMl ? n.waterMl / 1000 : null,
      outKcal,
      net: kcal !== null && outKcal !== null ? Math.round(kcal - outKcal) : null,
      proteinPerKg: proteinG !== null && kg ? proteinG / kg : null,
      proteinHit: proteinG !== null && proteinG >= targets.proteinG * 0.95,
      kcalOnTarget: kcal !== null && Math.abs(kcal - targets.kcal) <= targets.kcal * 0.1,
    });
  }

  const logged = list.filter((d) => d.logged);
  const avgOf = (f: (d: NutritionDay) => number | null) => mean(logged.map(f).filter((v): v is number => v !== null));
  const avg = {
    kcal: avgOf((d) => d.kcal), proteinG: avgOf((d) => d.proteinG), carbsG: avgOf((d) => d.carbsG), fatG: avgOf((d) => d.fatG),
    fibreG: avgOf((d) => d.fibreG), sugarG: avgOf((d) => d.sugarG), waterL: avgOf((d) => d.waterL), net: avgOf((d) => d.net),
    proteinPerKg: avgOf((d) => d.proteinPerKg),
  };
  const pk = (avg.proteinG ?? 0) * 4, ck = (avg.carbsG ?? 0) * 4, fk = (avg.fatG ?? 0) * 9, tot = pk + ck + fk;
  const split = tot > 0 ? { protein: pk / tot, carbs: ck / tot, fat: fk / tot } : null;

  // The protein streak counts back from the most recent logged day.
  let proteinStreak = 0;
  for (const d of [...logged].reverse()) { if (d.proteinHit) proteinStreak++; else break; }

  const weekStart = (d: string) => { const t = toT(d); const dow = (new Date(t).getUTCDay() + 6) % 7; return iso(t - dow * DAY); };
  const weekMap = new Map<string, NutritionDay[]>();
  for (const d of list) { const w = weekStart(d.date); weekMap.set(w, [...(weekMap.get(w) ?? []), d]); }
  const weeks: NutritionWeek[] = [...weekMap].map(([w, ds]) => {
    const lg = ds.filter((d) => d.logged);
    const m = (f: (d: NutritionDay) => number | null) => mean(lg.map(f).filter((v): v is number => v !== null));
    return {
      start: w,
      label: new Date(`${w}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
      logged: lg.length,
      kcal: m((d) => d.kcal), proteinG: m((d) => d.proteinG), carbsG: m((d) => d.carbsG), fatG: m((d) => d.fatG),
      fibreG: m((d) => d.fibreG), net: m((d) => d.net),
      proteinHits: lg.filter((d) => d.proteinHit).length,
    };
  }).reverse();

  /* meals ----------------------------------------------------------------- */
  const BUCKETS: Array<[string, number, number]> = [
    ['Morning (before 11)', 0, 11 * 60], ['Midday (11–3)', 11 * 60, 15 * 60], ['Afternoon (3–6)', 15 * 60, 18 * 60],
    ['Evening (6–10)', 18 * 60, 22 * 60], ['Late (after 10)', 22 * 60, 24 * 60],
  ];
  const bucketKcal = BUCKETS.map(() => 0);
  const byHour = Array.from({ length: 24 }, () => 0);
  const firsts: number[] = [], lasts: number[] = [], counts: number[] = [];
  const recent: MealStats['recent'] = [];
  for (const d of list) {
    const meals = (byDate.get(d.date)?.meals ?? [])
      .map((m) => ({ minutes: ukMinutes(m.at), kcal: m.kcal ?? 0, name: m.name }))
      .filter((m): m is { minutes: number; kcal: number; name: string } => m.minutes !== null && m.kcal > 0)
      .sort((a, b) => a.minutes - b.minutes);
    if (!meals.length) continue;
    counts.push(meals.length);
    firsts.push(meals[0].minutes);
    lasts.push(meals[meals.length - 1].minutes);
    for (const m of meals) {
      byHour[Math.floor(m.minutes / 60) % 24] += m.kcal;
      const b = BUCKETS.findIndex(([, a, z]) => m.minutes >= a && m.minutes < z);
      if (b >= 0) bucketKcal[b] += m.kcal;
    }
    recent.push({ date: d.date, meals: meals.map((m) => ({ ...m, time: hhmm(m.minutes) })) });
  }
  const bucketTotal = bucketKcal.reduce((a, b) => a + b, 0);
  const first = mean(firsts), last = mean(lasts);

  return {
    windowDays,
    days: list,
    logged: logged.length,
    avg,
    split,
    proteinHitDays: logged.filter((d) => d.proteinHit).length,
    proteinStreak,
    kcalOnTargetDays: logged.filter((d) => d.kcalOnTarget).length,
    impliedKgPerWeek: avg.net === null ? null : (avg.net * 7) / KCAL_PER_KG,
    bestProtein: logged.reduce<NutritionDay | null>((b, d) => (d.proteinG !== null && (!b || d.proteinG > (b.proteinG ?? 0)) ? d : b), null),
    highestKcal: logged.reduce<NutritionDay | null>((b, d) => (d.kcal !== null && (!b || d.kcal > (b.kcal ?? 0)) ? d : b), null),
    weeks,
    meals: {
      daysWithMeals: counts.length,
      mealsPerDay: mean(counts),
      firstMeal: first === null ? null : hhmm(first),
      lastMeal: last === null ? null : hhmm(last),
      windowHours: first === null || last === null ? null : (last - first) / 60,
      buckets: BUCKETS.map(([label], i) => ({ label, kcal: Math.round(bucketKcal[i]), share: bucketTotal ? bucketKcal[i] / bucketTotal : 0 })),
      byHour,
      recent: recent.slice(-10).reverse(),
    },
  };
}
