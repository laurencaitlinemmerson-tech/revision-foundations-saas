import type { HealthDay, Lift, ShiftDay, Workout } from '../daily-log/data';
import { MUSCLE_NAMES, WEEKLY_SETS, type LiftHistory, type MuscleGap, type MuscleKey } from './muscleMap';
import { TARGETS } from './targets';

/**
 * Today's plan, written the way a personal trainer would say it.
 *
 * The rest of the dashboard reports; this tells you what to do next. It reads
 * what today has held so far (steps, food logged, last night's sleep, the shift
 * rota, the lift log) and turns it into specific instructions: which exercises,
 * how many sets, what weight; what to eat and how much; how long to walk.
 * Each instruction carries the numbers behind it, so it can be checked.
 *
 * Rules, not a model: the same numbers always give the same plan, and every
 * figure it quotes is the one shown elsewhere on the page.
 *
 * Two things it is careful about:
 *   - A number that was never recorded says nothing. No steps synced is not a
 *     lazy day, and no food logged is not a fast.
 *   - Recovery comes first. When sleep or HRV says ease off, or a long shift
 *     fills the day, it does not also push for a gym session or more steps.
 */

export type SuggestionArea = 'Recover' | 'Train' | 'Eat' | 'Move';
/** do: worth acting on; ease: hold back; done: already handled today. */
export type SuggestionTone = 'do' | 'ease' | 'done';

export type Suggestion = {
  key: string;
  area: SuggestionArea;
  tone: SuggestionTone;
  /** The instruction, in a sentence or two. */
  text: string;
  /** Step-by-step detail: a session's exercises, a meal's portions. */
  plan?: string[];
  /** The numbers behind it. */
  why: string;
};

export type SuggestInput = {
  now: Date;
  days: HealthDay[];
  lifts: Lift[];
  workouts: Workout[];
  isStrength: (w: Workout) => boolean;
  /** Today and later, from the rota. Null when the calendar is not connected. */
  shifts: ShiftDay[] | null;
  gaps: MuscleGap[];
  /** Every logged movement's top sets, by lower-cased name. */
  history: Record<string, LiftHistory>;
  proteinTarget: number;
  /** A workout's display name, e.g. "Walking" or "Traditional Strength Training". */
  nameOf: (w: Workout) => string;
};

/* so far today ------------------------------------------------------------- */

export type TodayStat = {
  key: string;
  label: string;
  value: string;
  /** Against what, or what it is made of. */
  detail: string;
  /** Share of the day's target, 0–1, for a progress bar. Null where there is none. */
  pct: number | null;
};

/**
 * What today has already held, as the dashboard knows it right now. Only what
 * was recorded is shown: a stat with nothing synced is left out, not zeroed.
 */
export function buildTodaySoFar(input: SuggestInput): TodayStat[] {
  const { now, days, lifts, workouts, proteinTarget, nameOf } = input;
  const today = iso(now);
  const row = days.find((d) => d.date.slice(0, 10) === today) ?? null;
  const stats: TodayStat[] = [];
  const clamp = (n: number) => Math.max(0, Math.min(1, n));

  const steps = row?.activity.steps ?? null;
  if (steps !== null) {
    stats.push({
      key: 'steps', label: 'Steps', value: nf(steps),
      detail: steps >= TARGETS.stepGoal ? `goal of ${nf(TARGETS.stepGoal)} done` : `of ${nf(TARGETS.stepGoal)}, ${nf(TARGETS.stepGoal - steps)} to go`,
      pct: clamp(steps / TARGETS.stepGoal),
    });
  }

  const kcal = row?.nutrition.dietaryEnergyKcal ?? 0;
  if (kcal > 0) {
    const p = Math.round(row?.nutrition.proteinG ?? 0);
    stats.push({
      key: 'food', label: 'Eaten', value: `${nf(kcal)} kcal`,
      detail: `of ${nf(TARGETS.calorieTarget)} · protein ${p} of ${proteinTarget} g`,
      pct: clamp(kcal / TARGETS.calorieTarget),
    });
  }

  const active = row?.activity.activeEnergyKcal ?? null;
  const exMin = row?.activity.exerciseMinutes ?? null;
  if ((active ?? 0) > 0 || (exMin ?? 0) > 0) {
    stats.push({
      key: 'active', label: 'Burned', value: active ? `${nf(active)} kcal` : `${Math.round(exMin!)} min`,
      detail: active && exMin !== null ? `active · ${Math.round(exMin)} of ${TARGETS.exerciseMinutesPerDay} exercise min` : 'active',
      pct: exMin !== null ? clamp(exMin / TARGETS.exerciseMinutesPerDay) : null,
    });
  }

  const done = workouts.filter((w) => iso(new Date(w.startedAt)) === today);
  const liftsToday = lifts.filter((l) => l.performedOn.slice(0, 10) === today);
  if (done.length || liftsToday.length) {
    const parts = done.map((w) => `${nameOf(w)}${w.durationMin ? ` ${Math.round(w.durationMin)} min` : ''}`);
    if (liftsToday.length) {
      const sets = liftsToday.reduce((a, l) => a + l.sets.length, 0);
      parts.push(`${liftsToday.length} lift${liftsToday.length === 1 ? '' : 's'}, ${sets} sets logged`);
    }
    stats.push({
      key: 'workouts', label: 'Trained', value: `${done.length + (liftsToday.length && !done.length ? 1 : 0)} session${done.length > 1 ? 's' : ''}`,
      detail: parts.join(' · '), pct: null,
    });
  }

  const water = row?.nutrition.waterMl ?? 0;
  if (water > 0) {
    stats.push({
      key: 'water', label: 'Water', value: `${(water / 1000).toFixed(1)} L`,
      detail: `of ${TARGETS.waterTargetL} L`, pct: clamp(water / 1000 / TARGETS.waterTargetL),
    });
  }

  const sleep = row?.sleep.totalMin ?? null;
  if (sleep !== null && sleep >= 120) {
    stats.push({
      key: 'sleep', label: 'Slept', value: hm(sleep),
      detail: `last night, of ${TARGETS.sleepTargetH}h`, pct: clamp(sleep / 60 / TARGETS.sleepTargetH),
    });
  }
  return stats;
}

const MAX = 5;
const DAY = 86_400_000;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nf = (n: number) => Math.round(n).toLocaleString('en-GB');
const kg = (n: number) => `${Math.round(n * 10) / 10}`.replace(/\.0$/, '');
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const hm = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, '0')}m`;
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const shortDate = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const SHIFT_NAME: Record<ShiftDay['kind'], string> = {
  night: 'a night shift', long: 'a long day', early: 'an early shift', late: 'a late shift', day: 'a shift', off: 'a day off',
};
const shiftTimes = (s: ShiftDay) => (s.start && s.end ? ` (${s.start}–${s.end})` : '');
/** Shifts that leave no sensible room for a gym session. */
const isHeavyShift = (s: ShiftDay | undefined) => !!s && s.shift && (s.kind === 'long' || s.kind === 'night');

/* training prescription --------------------------------------------------- */

/** Single-joint movements take higher reps; everything else is a compound. */
const ISOLATION = /raise|curl|extension|abduct|adduct|kickback|kick back|fly|flye|pushdown|push down|calf|face pull|clam|hydrant|walk|crossover|shrug/;

/**
 * Sets, reps and load for one movement, by double progression from its last top
 * set: work up to the top of the rep range at a load, then add 2.5 kg.
 */
function prescribe(name: string, sets: number, history: Record<string, LiftHistory>): string {
  const isolation = ISOLATION.test(name.toLowerCase());
  const [lo, hi] = isolation ? [12, 15] : [8, 10];
  const h = history[name.trim().toLowerCase()];
  const last = h?.points[h.points.length - 1];
  const label = h?.name ?? name;
  if (!last || last.topSetKg <= 0) {
    return `${label}: ${sets} × ${lo}–${hi}. Pick a weight you could lift 2–3 more times.`;
  }
  const was = `last time ${kg(last.topSetKg)} kg × ${last.topReps} on ${shortDate(last.date)}`;
  if (last.topReps >= hi) {
    return `${label}: ${sets} × ${lo}–${hi} at ${kg(last.topSetKg + 2.5)} kg. Go up 2.5 kg (${was}).`;
  }
  if (last.topReps < lo - 2) {
    return `${label}: ${sets} × ${lo} at ${kg(last.topSetKg)} kg. Same weight, build the reps (${was}).`;
  }
  return `${label}: ${sets} × ${Math.min(hi, last.topReps + 1)} at ${kg(last.topSetKg)} kg. One more rep than last time (${was}).`;
}

const LOWER = new Set<MuscleKey>(['glutesMax', 'glutesMed', 'glutesMin', 'quads', 'hamstrings', 'adductors', 'calves']);
const CORE = new Set<MuscleKey>(['abs', 'obliques', 'lowerBack']);
const regionOf = (k: MuscleKey) => (LOWER.has(k) ? 'lower' : CORE.has(k) ? 'core' : 'upper');
/** How a focus reads aloud: the three glutes are just "glutes" in a session. */
const focusName = (k: MuscleKey) => (k.startsWith('glutes') ? 'glutes' : MUSCLE_NAMES[k].toLowerCase());

/**
 * A session built around the week's biggest gap, the way a programme would be:
 * one region (lower or upper body), up to four movements for different muscles,
 * three or four working sets apiece, big compound lifts first.
 */
function buildSession(gaps: MuscleGap[], history: Record<string, LiftHistory>) {
  const sorted = [...gaps].sort((a, b) => b.need - a.need);
  const region = sorted[0] ? regionOf(sorted[0].muscle) : 'lower';
  const pool = [
    ...sorted.filter((g) => regionOf(g.muscle) === region),
    // Core work fits on either day if the region runs short.
    ...sorted.filter((g) => regionOf(g.muscle) === 'core' && region !== 'core'),
  ];
  const chosen: Array<{ muscle: MuscleKey; move: string; sets: number }> = [];
  const used = new Set<string>();
  for (const g of pool) {
    const move = g.options.find((o) => !used.has(o.toLowerCase()));
    if (!move) continue;
    used.add(move.toLowerCase());
    chosen.push({ muscle: g.muscle, move, sets: g.need >= 6 ? 4 : 3 });
    if (chosen.length === 4) break;
  }
  // Compounds while fresh, single-joint work after.
  chosen.sort((a, b) => Number(ISOLATION.test(a.move.toLowerCase())) - Number(ISOLATION.test(b.move.toLowerCase())));
  const lines = chosen.map((c) => prescribe(c.move, c.sets, history));
  const totalSets = chosen.reduce((a, c) => a + c.sets, 0);
  // About two and a half minutes a working set, plus a warm-up.
  const minutes = round5(totalSets * 2.5 + 10);
  const focus = [...new Set(chosen.map((c) => focusName(c.muscle)))];
  const title = region === 'lower' ? 'Lower body' : region === 'upper' ? 'Upper body' : 'Core';
  return { chosen, lines, minutes, focus, title, lead: sorted[0] };
}

/* food --------------------------------------------------------------------- */

type Food = { name: string; unit: string; amount: number; protein: number; kcal: number };
/** Per typical portion. Lean first, so a tight calorie budget still fits. */
const CHICKEN: Food = { name: 'chicken breast', unit: 'g', amount: 150, protein: 46, kcal: 250 };
const YOGHURT: Food = { name: '0% Greek yoghurt', unit: 'g', amount: 200, protein: 20, kcal: 115 };
const TUNA: Food = { name: 'tinned tuna', unit: 'g', amount: 120, protein: 30, kcal: 130 };
const SHAKE: Food = { name: 'whey protein shake', unit: 'scoop', amount: 1, protein: 24, kcal: 120 };

type Portion = { f: Food; amount: number; protein: number; kcal: number };

function portion(f: Food, scale: number): Portion {
  const amount = f.unit === 'g' ? Math.round((f.amount * scale) / 25) * 25 : Math.max(1, Math.round(f.amount * scale));
  const k = amount / f.amount;
  return { f, amount, protein: Math.round(f.protein * k), kcal: Math.round(f.kcal * k) };
}
const say = (p: Portion) =>
  `${p.amount}${p.f.unit === 'g' ? ' g' : ` ${p.f.unit}${p.amount > 1 ? 's' : ''}`} ${p.f.name}: ${p.protein} g protein, ${p.kcal} kcal`;

/** One or two portions that close the protein gap inside the calories left. */
function proteinPlan(leftP: number, leftK: number): { lines: string[]; protein: number; kcal: number } {
  if (leftP <= 35) {
    const pick = leftK < 300 ? SHAKE : TUNA;
    const p = portion(pick, Math.min(2, leftP / pick.protein));
    return { lines: [`Snack: ${say(p)}.`], protein: p.protein, kcal: p.kcal };
  }
  const main = portion(CHICKEN, Math.min(1.4, Math.max(1, (leftP - 20) / CHICKEN.protein)));
  const lines = [`Main meal: ${say(main)}. Add veg and a fist-sized portion of carbs.`];
  let protein = main.protein;
  let kcal = main.kcal;
  if (leftP - main.protein > 10) {
    const snack = portion(leftK - main.kcal < 250 ? SHAKE : YOGHURT, 1);
    lines.push(`Snack later: ${say(snack)}.`);
    protein += snack.protein;
    kcal += snack.kcal;
  }
  return { lines, protein, kcal };
}

/* the plan ----------------------------------------------------------------- */

export function buildSuggestions(input: SuggestInput): Suggestion[] {
  const { now, days, lifts, workouts, isStrength, shifts, gaps, history, proteinTarget } = input;
  const today = iso(now);
  const tomorrow = iso(new Date(now.getTime() + DAY));
  const hour = now.getHours() + now.getMinutes() / 60;

  const todayRow = days.find((d) => d.date.slice(0, 10) === today) ?? null;
  const before = days.filter((d) => d.date.slice(0, 10) < today).slice(-28);
  const shiftToday = shifts?.find((s) => s.date === today && s.shift);
  const shiftTomorrow = shifts?.find((s) => s.date === tomorrow && s.shift);

  // Lights out nine hours before tomorrow's shift starts (eight asleep, one to get
  // ready), or 22:30 with nothing booked.
  const bedtime = (() => {
    const m = shiftTomorrow?.start?.match(/^(\d{1,2}):(\d{2})/);
    if (!m) return '22:30';
    const mins = ((Number(m[1]) * 60 + Number(m[2]) - 9 * 60) + 24 * 60) % (24 * 60);
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  })();

  // Days with any strength work, from the lift log and from synced workouts.
  const strengthDays = new Set<string>([
    ...lifts.map((l) => l.performedOn.slice(0, 10)),
    ...workouts.filter(isStrength).map((w) => iso(new Date(w.startedAt))),
  ]);
  const trainedDays = new Set<string>([
    ...strengthDays,
    ...workouts.filter((w) => (w.durationMin ?? 0) >= 20).map((w) => iso(new Date(w.startedAt))),
  ]);
  const liftedToday = strengthDays.has(today);

  const out: Suggestion[] = [];
  let easeOff = false;

  /* recover ---------------------------------------------------------------- */

  const sleepMin = todayRow?.sleep.totalMin ?? null;
  // Under two hours is the sync sending fragments, not a night.
  if (sleepMin !== null && sleepMin >= 120 && sleepMin < 360) {
    easeOff = true;
    out.push({
      key: 'sleep', area: 'Recover', tone: 'ease',
      text: `Light day. If you train, drop your weights by 10–20% and stop 3 reps short of failure. Lights out by ${bedtime} tonight.`,
      why: `You slept ${hm(sleepMin)}, against ${TARGETS.sleepTargetH}h.`,
    });
  }

  const hrv = todayRow?.heart.hrvMs ?? null;
  const hrvBase = mean(before.map((d) => d.heart.hrvMs).filter((x): x is number => x !== null && x > 0));
  const hrvCount = before.filter((d) => (d.heart.hrvMs ?? 0) > 0).length;
  if (hrv !== null && hrvBase !== null && hrvCount >= 7 && hrv < hrvBase * 0.8) {
    easeOff = true;
    out.push({
      key: 'hrv', area: 'Recover', tone: 'ease',
      text: 'No heavy lifting today. Do a 20–30 minute easy walk instead, at a pace where you could hold a conversation.',
      why: `HRV is ${Math.round(hrv)} ms, against your usual ${Math.round(hrvBase)} ms: your body is under strain.`,
    });
  }

  let streak = 0;
  for (let i = trainedDays.has(today) ? 0 : 1; i < 14; i++) {
    if (trainedDays.has(iso(new Date(now.getTime() - i * DAY)))) streak++;
    else break;
  }
  if (streak >= 4 && !trainedDays.has(today)) {
    easeOff = true;
    out.push({
      key: 'streak', area: 'Recover', tone: 'ease',
      text: 'Rest day. Walk 20–30 minutes at an easy pace and stretch for 10. Back to lifting tomorrow.',
      why: `${streak} training days in a row. Muscle is built while you recover.`,
    });
  }

  if (shiftToday?.kind === 'night') {
    easeOff = true;
    out.push({
      key: 'night', area: 'Recover', tone: 'ease',
      text: 'Night shift tonight. No lifting today.',
      plan: [
        'Nap 60–90 minutes this afternoon.',
        'Eat a proper meal before you go in, with protein and slow carbs.',
        'Pack a protein snack for your break.',
      ],
      why: `On the rota${shiftTimes(shiftToday)}.`,
    });
  }

  /* train ------------------------------------------------------------------ */

  // Monday-based week, to match the rest of the dashboard.
  const dow = (now.getDay() + 6) % 7;
  const weekStart = iso(new Date(now.getTime() - dow * DAY));
  const sessionsThisWeek = [...strengthDays].filter((d) => d >= weekStart && d <= today).length;
  const daysLeft = 7 - dow; // including today
  const needed = Math.max(0, TARGETS.sessionsPerWeek - sessionsThisWeek);
  const weekWhy = `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions done this week, ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.`;

  const sessionSuggestion = (lead: string): Suggestion => {
    const s = buildSession(gaps, history);
    const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
    // Only once there is a lift log: with none, every muscle is "behind".
    const behind = s.lead && lifts.length
      ? ` ${MUSCLE_NAMES[s.lead.muscle]} is furthest behind, at ${s.lead.perWeek} sets this week against ${WEEKLY_SETS.low}.`
      : '';
    return {
      key: 'train', area: 'Train', tone: 'do',
      text: s.chosen.length
        ? `${lead} ${s.title}, about ${s.minutes} minutes: ${and(s.focus)}. Warm up for 5 minutes, then rest 90 seconds between sets.`
        : `${lead} Train whatever you have planned.`,
      plan: s.lines.length ? s.lines : undefined,
      why: `${weekWhy}${behind}`,
    };
  };

  if (liftedToday) {
    out.push({
      key: 'lifted', area: 'Train', tone: 'done',
      text: 'Session done. Now hit your protein and get to bed on time: that’s what turns today’s work into progress.',
      why: `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions done this week.`,
    });
  } else if (isHeavyShift(shiftToday) && shiftToday!.kind !== 'night') {
    out.push({
      key: 'shift', area: 'Train', tone: 'ease',
      text: `No gym today: you’re on ${SHIFT_NAME[shiftToday!.kind]}. Walk for 10 minutes on your break and drink 500 ml of water before you start.`,
      why: `On the rota${shiftTimes(shiftToday!)}.`,
    });
  } else if (!easeOff && needed > 0) {
    if (isHeavyShift(shiftTomorrow)) {
      out.push(sessionSuggestion(`Lift today: you’re on ${SHIFT_NAME[shiftTomorrow!.kind]} tomorrow, so today is your window.`));
    } else if (needed >= daysLeft) {
      out.push(sessionSuggestion('Lift today to stay on track this week.'));
    } else if (hour < 20) {
      out.push(sessionSuggestion('Lift today if you can.'));
    }
  } else if (!easeOff && needed === 0 && sessionsThisWeek > 0) {
    out.push({
      key: 'week', area: 'Train', tone: 'done',
      text: 'This week’s sessions are done. A walk today is plenty; anything more is a bonus.',
      why: `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions done this week.`,
    });
  }

  /* eat -------------------------------------------------------------------- */

  const n = todayRow?.nutrition;
  const kcal = n?.dietaryEnergyKcal ?? 0;
  const protein = n?.proteinG ?? 0;
  const target = TARGETS.calorieTarget;

  if (kcal <= 0) {
    if (hour >= 11) {
      out.push({
        key: 'log', area: 'Eat', tone: 'do',
        text: 'Log what you’ve eaten so far today, so the rest of your food can be planned.',
        why: 'No food has synced for today yet.',
      });
    }
  } else {
    const leftK = Math.round(target - kcal);
    const leftP = Math.round(proteinTarget - protein);
    if (kcal > target * 1.1) {
      out.push({
        key: 'over', area: 'Eat', tone: 'ease',
        text: 'You’re over for today, and that’s fine. Don’t skip meals tomorrow to make up for it: eat to target as normal and get your steps in.',
        why: `${nf(kcal)} kcal against ${nf(target)}, ${nf(kcal - target)} over.`,
      });
    } else if (leftP > 20 && hour >= 13) {
      const p = proteinPlan(leftP, leftK);
      const spare = leftK - p.kcal;
      out.push({
        key: 'protein', area: 'Eat', tone: 'do',
        text: `Make the rest of today protein-first. ${spare >= 0
          ? `This gets you to target with about ${nf(Math.round(spare / 10) * 10)} kcal to spare.`
          : 'This goes slightly over on calories; protein matters more today.'}`,
        plan: p.lines,
        why: `${leftP} g protein left and ${nf(Math.max(0, leftK))} kcal to go (${Math.round(protein)} g of ${proteinTarget} g eaten).`,
      });
    } else if (leftP <= 0 && Math.abs(leftK) <= target * 0.1) {
      out.push({
        key: 'fed', area: 'Eat', tone: 'done',
        text: 'Calories and protein are both on target. Nothing more needed today.',
        why: `${nf(kcal)} kcal and ${Math.round(protein)} g protein.`,
      });
    }

    const waterL = n?.waterMl ? n.waterMl / 1000 : null;
    if (waterL !== null && hour >= 15 && waterL < TARGETS.waterTargetL * 0.5) {
      const leftMl = Math.round(((TARGETS.waterTargetL - waterL) * 1000) / 250) * 250;
      out.push({
        key: 'water', area: 'Eat', tone: 'do',
        text: `Drink 500 ml now, then a glass every hour until bed: ${nf(leftMl)} ml to go.`,
        why: `${waterL.toFixed(1)} L of ${TARGETS.waterTargetL} L so far.`,
      });
    }
  }

  /* move ------------------------------------------------------------------- */

  const steps = todayRow?.activity.steps ?? null;
  const goal = TARGETS.stepGoal;
  const cardioToday = workouts.filter((w) => iso(new Date(w.startedAt)) === today && !isStrength(w) && (w.durationMin ?? 0) >= 10);
  if (cardioToday.length) {
    const mins = Math.round(cardioToday.reduce((a, w) => a + (w.durationMin ?? 0), 0));
    const burned = Math.round(cardioToday.reduce((a, w) => a + (w.energyKcal ?? 0), 0));
    out.push({
      key: 'cardio-done', area: 'Move', tone: 'done',
      text: `${cardioToday.map((w) => input.nameOf(w)).join(' and ')} done: ${mins} minutes${burned ? `, ${nf(burned)} kcal` : ''}. That counts.`,
      why: 'Synced from your watch today.',
    });
  }
  if (steps !== null) {
    const left = goal - steps;
    // About 100 steps a minute at a brisk pace, rounded up to 5 minutes.
    const walkMin = Math.max(5, Math.ceil(left / 100 / 5) * 5);
    // Where a steady day would be by now, between 7am and 9pm.
    const expected = goal * Math.min(1, Math.max(0, (hour - 7) / 14));
    if (steps >= goal) {
      out.push({
        key: 'steps-done', area: 'Move', tone: 'done',
        text: `Step goal done: ${nf(steps)} steps. Good work.`,
        why: `${nf(steps - goal)} over your ${nf(goal)} target.`,
      });
    } else if (shiftToday) {
      out.push({
        key: 'steps', area: 'Move', tone: 'done',
        text: `${nf(steps)} steps so far. Your shift will cover most of the rest, so no need to chase them.`,
        why: `${nf(left)} to go to ${nf(goal)}.`,
      });
    } else if (hour >= 9) {
      const behind = hour >= 12 && steps < expected * 0.8;
      out.push({
        key: 'steps', area: 'Move', tone: easeOff ? 'ease' : 'do',
        text: behind
          ? walkMin <= 60
            ? `You’re at ${nf(steps)} steps, behind for this time of day. Walk ${walkMin} minutes at a brisk pace to reach ${nf(goal)}.`
            : `You’re at ${nf(steps)} steps, behind for this time of day. Walk 30 minutes at a brisk pace now, or two 15s, and pick up the rest as you go.`
          : hour >= 12
            ? `You’re at ${nf(steps)} steps, on pace. A ${walkMin}-minute walk later finishes your ${nf(goal)}.`
            : `You’re at ${nf(steps)} steps. Keep moving through the day; ${nf(left)} to go.`,
        why: hour >= 12
          ? `${nf(left)} to go; a steady day would be near ${nf(Math.round(expected / 100) * 100)} by now.`
          : `${nf(left)} to go to ${nf(goal)}.`,
      });
    }
  }

  // Recovery first, then what to do, then what is already done.
  const rank: Record<SuggestionTone, number> = { ease: 0, do: 1, done: 2 };
  const recoverFirst = (s: Suggestion) => (s.area === 'Recover' ? 0 : 1);
  return out
    .map((s, i) => ({ s, i }))
    .sort((a, b) => recoverFirst(a.s) - recoverFirst(b.s) || rank[a.s.tone] - rank[b.s.tone] || a.i - b.i)
    .slice(0, MAX)
    .map(({ s }) => s);
}
