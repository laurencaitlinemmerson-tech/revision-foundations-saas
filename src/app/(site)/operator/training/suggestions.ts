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

type Slot = 'breakfast' | 'lunch' | 'dinner';
type Meal = { name: string; items: string; protein: number; kcal: number; when?: Slot[] };

/**
 * Real meals with amounts, the way a coach would write them out. Figures are
 * approximate, from typical UK supermarket labels, and rounded.
 */
const MEALS: Meal[] = [
  { name: 'Chicken stir-fry', when: ['lunch', 'dinner'], protein: 52, kcal: 560,
    items: '150 g chicken breast, a 300 g bag of stir-fry veg, a 125 g pouch of microwave basmati rice and 1 tbsp soy sauce' },
  { name: 'Turkey chilli', when: ['dinner'], protein: 60, kcal: 610,
    items: '200 g 5% fat turkey mince, half a tin of kidney beans, half a tin of chopped tomatoes, chilli powder, and a 125 g pouch of microwave rice' },
  { name: 'Salmon traybake', when: ['dinner'], protein: 33, kcal: 440,
    items: '1 salmon fillet (about 120 g), 200 g new potatoes and 100 g tenderstem broccoli, roasted with a squeeze of lemon' },
  { name: 'Tuna jacket potato', when: ['lunch', 'dinner'], protein: 34, kcal: 430,
    items: '1 medium jacket potato, 1 tin of tuna in spring water mixed with 1 tbsp light mayo, and a side salad' },
  { name: 'Big omelette', when: ['breakfast', 'lunch', 'dinner'], protein: 42, kcal: 450,
    items: '3 eggs plus 100 ml liquid egg whites, 30 g lighter cheddar, a handful of spinach, and 1 slice of wholemeal toast' },
  { name: 'Chicken wrap', when: ['lunch'], protein: 40, kcal: 380,
    items: '1 high-protein wrap, 100 g cooked chicken breast slices, salad, and 1 tbsp tzatziki' },
  { name: 'Greek yoghurt bowl', when: ['breakfast'], protein: 28, kcal: 330,
    items: '250 g 0% Greek yoghurt, 30 g granola and a handful of berries' },
];

const SNACKS: Meal[] = [
  { name: 'Greek yoghurt and berries', protein: 20, kcal: 150, items: '200 g 0% Greek yoghurt with 80 g berries' },
  { name: 'Protein shake', protein: 24, kcal: 120, items: '1 scoop of whey made with water' },
  { name: 'Cottage cheese on rice cakes', protein: 17, kcal: 190, items: '150 g cottage cheese on 2 rice cakes' },
  { name: 'Beef jerky', protein: 16, kcal: 100, items: '1 bag, about 35 g' },
  { name: 'Protein bar', protein: 20, kcal: 200, items: '1 bar with about 20 g protein on the label' },
];

const slotFor = (hour: number): Slot | null =>
  hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 21 ? 'dinner' : null;
const SLOT_NAME: Record<Slot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' };
const mealLine = (label: string, m: Meal) =>
  `${label} · ${m.name}: ${m.items}. About ${m.protein} g protein, ${nf(m.kcal)} kcal.`;

/**
 * The rest of today's food: two meal options for the next meal that fit the
 * calories left, then a snack if protein is still short. Late, or with little
 * room left, snacks only.
 */
function foodPlan(leftP: number, leftK: number, hour: number) {
  const slot = slotFor(hour);
  const lines: string[] = [];
  let protein = 0;
  let kcal = 0;

  if (slot && leftK >= 350) {
    // Fits with room to spare, most protein for the calories first.
    const fits = MEALS
      .filter((m) => m.when?.includes(slot) && m.kcal <= leftK - 50)
      .sort((a, b) => b.protein / b.kcal - a.protein / a.kcal || b.protein - a.protein);
    const options = fits.slice(0, 2);
    if (options.length) {
      options.forEach((m, i) => lines.push(mealLine(i === 0 ? SLOT_NAME[slot] : 'Or', m)));
      // Plan the rest around the option with less protein, so either choice works.
      const lean = options.reduce((a, b) => (b.protein < a.protein ? b : a));
      protein = lean.protein;
      kcal = Math.max(...options.map((m) => m.kcal));
    }
  }

  // Then up to two snacks while protein is still short, leanest first.
  const used = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const restP = leftP - protein;
    const restK = leftK - kcal;
    if (restP <= 10 || restK < 100) break;
    const snack = SNACKS
      .filter((m) => !used.has(m.name) && m.kcal <= restK)
      .sort((a, b) => b.protein / b.kcal - a.protein / a.kcal)[0];
    if (!snack) break;
    used.add(snack.name);
    lines.push(mealLine(lines.length ? (i === 0 ? 'Later' : 'And') : 'Snack', snack));
    protein += snack.protein;
    kcal += snack.kcal;
  }
  return { lines, protein, kcal, slot, options: lines.filter((l) => !/^(Later|And|Snack) ·/.test(l)).length };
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

  // How much today has already asked of the body. A day this full has done the
  // job: the right call is to recover, not to add a session or more steps.
  const stepsSoFar = todayRow?.activity.steps ?? null;
  const exMin = todayRow?.activity.exerciseMinutes ?? null;
  const activeK = todayRow?.activity.activeEnergyKcal ?? null;
  const activeBase = mean(before.map((d) => d.activity.activeEnergyKcal).filter((x): x is number => x !== null && x > 0));
  const bigSteps = (stepsSoFar ?? 0) >= TARGETS.stepGoal * 1.5;
  const bigExercise = (exMin ?? 0) >= TARGETS.exerciseMinutesPerDay * 2;
  const bigBurn = activeK !== null && activeK >= 500 && (activeBase === null || activeK >= activeBase * 1.5);
  const bigDay = bigSteps || bigExercise || bigBurn;
  const bigDayWhy = [
    stepsSoFar !== null && `${nf(stepsSoFar)} steps`,
    exMin !== null && `${Math.round(exMin)} exercise minutes`,
    activeK !== null && `${nf(activeK)} kcal active${activeBase ? ` (usual ${nf(activeBase)})` : ''}`,
  ].filter(Boolean).join(', ');

  /* recover ---------------------------------------------------------------- */

  if (bigDay && !liftedToday) {
    easeOff = true;
    // Monday-based week, to say whether the session moves.
    const dowNow = (now.getDay() + 6) % 7;
    const wkStart = iso(new Date(now.getTime() - dowNow * DAY));
    const wkDone = [...strengthDays].filter((d) => d >= wkStart && d <= today).length;
    const owed = wkDone < TARGETS.sessionsPerWeek;
    out.push({
      key: 'big-day', area: 'Recover', tone: 'ease',
      text: hour >= 14
        ? 'You’ve done a big day already. Rest at home tonight: no gym and no extra walking.'
        : 'You’ve done a lot already today. Take the rest of it easy: no gym today.',
      plan: [
        ...(owed && !isHeavyShift(shiftTomorrow) ? ['Lift tomorrow instead. Today has already been your workout.'] : []),
        'Feet up for an hour. Your legs have done the work.',
        'Stretch for 10 minutes. Hold each of hips, hamstrings and calves for 30 seconds a side.',
        'Eat a proper dinner with protein in it, not just snacks.',
        `Lights out by ${bedtime}.`,
      ],
      why: `${bigDayWhy} today.`,
    });
  }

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
  if (streak >= 4 && !trainedDays.has(today) && !bigDay) {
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
    const bfast = hour >= 6 && hour < 11 ? foodPlan(proteinTarget, target, hour) : null;
    if (bfast && bfast.options) {
      out.push({
        key: 'breakfast', area: 'Eat', tone: 'do',
        text: 'Start the day with protein. Pick one of these for breakfast.',
        plan: bfast.lines.slice(0, bfast.options),
        why: `${proteinTarget} g protein to hit today; a protein breakfast makes the rest of the day easier.`,
      });
    } else if (hour >= 11) {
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
    } else if (leftP > 15 && leftK > 0) {
      const p = foodPlan(leftP, leftK, hour);
      if (p.lines.length) {
        const spare = Math.round((leftK - p.kcal) / 10) * 10;
        const meal = p.slot && p.options > 0 ? `${SLOT_NAME[p.slot].toLowerCase()} should do the heavy lifting on protein` : 'top up your protein';
        out.push({
          key: 'protein', area: 'Eat', tone: 'do',
          text: `${meal.charAt(0).toUpperCase()}${meal.slice(1)}. ${p.options > 1
            ? `Pick one of these${p.lines.length > p.options ? `, then ${p.lines.length - p.options > 1 ? 'the snacks' : 'the snack'}` : ''}.`
            : p.lines.length > 1 ? 'Have these.' : 'Have this.'}`
            + (spare >= 0 ? ` That leaves about ${nf(spare)} kcal spare.` : '')
            + (bigDay && spare > 150 ? ` You’ve burned a lot today, so eat up to your ${nf(target)}: don’t leave calories on the table after a day like this.` : ''),
          plan: p.lines,
          why: `${leftP} g protein left and ${nf(leftK)} kcal to go (${Math.round(protein)} g of ${proteinTarget} g eaten).`,
        });
      }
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
  if (cardioToday.length && !bigDay) {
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
    if (steps >= goal && bigDay) {
      // Already said in the rest instruction.
    } else if (steps >= goal) {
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
            ? `You’re at ${nf(steps)} steps, on pace. A ${walkMin}-minute walk ${hour >= 20 ? 'before bed' : 'later'} finishes your ${nf(goal)}.`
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
