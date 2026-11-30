import type { HealthDay, Lift, ShiftDay, Workout } from '../daily-log/data';
import { MUSCLE_NAMES, WEEKLY_SETS, type MuscleGap } from './muscleMap';
import { TARGETS } from './targets';

/**
 * Suggestions for today.
 *
 * The rest of the dashboard reports; this looks ahead. It reads what today has
 * already held (steps so far, food logged, last night's sleep, the shift rota)
 * and says what would help with the rest of it. Each suggestion carries the
 * numbers behind it, so it can be checked rather than taken on trust.
 *
 * Rules, not a model: the same numbers always give the same advice, and every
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
  text: string;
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
  proteinTarget: number;
};

const MAX = 5;
const DAY = 86_400_000;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nf = (n: number) => Math.round(n).toLocaleString('en-GB');
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const hm = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, '0')}m`;

const SHIFT_NAME: Record<ShiftDay['kind'], string> = {
  night: 'a night shift', long: 'a long day', early: 'an early shift', late: 'a late shift', day: 'a shift', off: 'a day off',
};
const shiftTimes = (s: ShiftDay) => (s.start && s.end ? ` (${s.start}–${s.end})` : '');
/** Shifts that leave no sensible room for a gym session. */
const isHeavyShift = (s: ShiftDay | undefined) => !!s && s.shift && (s.kind === 'long' || s.kind === 'night');

export function buildSuggestions(input: SuggestInput): Suggestion[] {
  const { now, days, lifts, workouts, isStrength, shifts, gaps, proteinTarget } = input;
  const today = iso(now);
  const tomorrow = iso(new Date(now.getTime() + DAY));
  const hour = now.getHours() + now.getMinutes() / 60;

  const todayRow = days.find((d) => d.date.slice(0, 10) === today) ?? null;
  const before = days.filter((d) => d.date.slice(0, 10) < today).slice(-28);
  const shiftToday = shifts?.find((s) => s.date === today && s.shift);
  const shiftTomorrow = shifts?.find((s) => s.date === tomorrow && s.shift);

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
      text: 'Short night. Keep any training easy today and aim for an earlier night.',
      why: `${hm(sleepMin)} of sleep, against ${TARGETS.sleepTargetH}h.`,
    });
  }

  const hrv = todayRow?.heart.hrvMs ?? null;
  const hrvBase = mean(before.map((d) => d.heart.hrvMs).filter((x): x is number => x !== null && x > 0));
  const hrvCount = before.filter((d) => (d.heart.hrvMs ?? 0) > 0).length;
  if (hrv !== null && hrvBase !== null && hrvCount >= 7 && hrv < hrvBase * 0.8) {
    easeOff = true;
    out.push({
      key: 'hrv', area: 'Recover', tone: 'ease',
      text: 'Your body is showing strain today. A lighter day would make sense.',
      why: `HRV ${Math.round(hrv)} ms, against your usual ${Math.round(hrvBase)} ms.`,
    });
  }

  let streak = 0;
  for (let i = liftedToday || trainedDays.has(today) ? 0 : 1; i < 14; i++) {
    if (trainedDays.has(iso(new Date(now.getTime() - i * DAY)))) streak++;
    else break;
  }
  if (streak >= 4 && !trainedDays.has(today)) {
    easeOff = true;
    out.push({
      key: 'streak', area: 'Recover', tone: 'ease',
      text: 'Good day for rest or an easy walk. Muscles grow in the recovery, not the session.',
      why: `${streak} days of training in a row.`,
    });
  }

  if (shiftToday?.kind === 'night') {
    easeOff = true;
    out.push({
      key: 'night', area: 'Recover', tone: 'ease',
      text: 'Night shift tonight. Nap beforehand if you can, and skip heavy lifting today.',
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
  const topGap = [...gaps].sort((a, b) => b.need - a.need)[0];
  // Only once there is a lift log: with none, every muscle is "lowest".
  const gapNote = topGap && lifts.length
    ? ` ${MUSCLE_NAMES[topGap.muscle]} is lowest, at ${topGap.perWeek} sets a week against ${WEEKLY_SETS.low}`
      + `${topGap.options[0] ? `: add ${Math.min(topGap.need, 4)} sets of ${topGap.options[0].toLowerCase()}` : ''}.`
    : '';

  if (liftedToday) {
    out.push({
      key: 'lifted', area: 'Train', tone: 'done',
      text: 'Session done today. Protein and a good night’s sleep are what turn it into progress.',
      why: `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions this week.`,
    });
  } else if (isHeavyShift(shiftToday) && shiftToday!.kind !== 'night') {
    out.push({
      key: 'shift', area: 'Train', tone: 'ease',
      text: `You’re on ${SHIFT_NAME[shiftToday!.kind]} today, so skip the gym. A walk on your break is plenty.`,
      why: `On the rota${shiftTimes(shiftToday!)}.`,
    });
  } else if (!easeOff && needed > 0) {
    const tight = needed >= daysLeft;
    const why = `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions this week, ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.${gapNote}`;
    if (isHeavyShift(shiftTomorrow)) {
      out.push({
        key: 'train', area: 'Train', tone: 'do',
        text: `Good day to lift: you’re on ${SHIFT_NAME[shiftTomorrow!.kind]} tomorrow, so today is the window.`,
        why,
      });
    } else if (tight || hour < 20) {
      out.push({
        key: 'train', area: 'Train', tone: 'do',
        text: tight ? 'Lifting today keeps the week on track.' : 'Room for a session today if it suits you.',
        why,
      });
    }
  } else if (!easeOff && needed === 0 && sessionsThisWeek > 0) {
    out.push({
      key: 'week', area: 'Train', tone: 'done',
      text: 'This week’s sessions are done. Anything extra is a bonus, not a requirement.',
      why: `${sessionsThisWeek} of ${TARGETS.sessionsPerWeek} sessions this week.`,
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
        text: 'Nothing logged today yet. Logging as you go lets these suggestions help with food too.',
        why: 'No food has synced for today.',
      });
    }
  } else {
    const leftK = Math.round(target - kcal);
    const leftP = Math.round(proteinTarget - protein);
    if (kcal > target * 1.1) {
      out.push({
        key: 'over', area: 'Eat', tone: 'ease',
        text: 'Over today’s calories. No need to make up for it tomorrow: one day doesn’t move the trend.',
        why: `${nf(kcal)} kcal against ${nf(target)}.`,
      });
    } else if (leftP > 25 && hour >= 13) {
      out.push({
        key: 'protein', area: 'Eat', tone: 'do',
        text: 'Make your next meal protein-led: chicken, fish, Greek yoghurt, eggs or a shake.',
        why: `${leftP} g protein left with about ${nf(Math.max(0, leftK))} kcal to go.`,
      });
    } else if (leftP <= 0 && Math.abs(leftK) <= target * 0.1) {
      out.push({
        key: 'fed', area: 'Eat', tone: 'done',
        text: 'Calories and protein are both on target today.',
        why: `${nf(kcal)} kcal and ${Math.round(protein)} g protein.`,
      });
    }

    const waterL = n?.waterMl ? n.waterMl / 1000 : null;
    if (waterL !== null && hour >= 15 && waterL < TARGETS.waterTargetL * 0.5) {
      out.push({
        key: 'water', area: 'Eat', tone: 'do',
        text: 'Water is low. Have a glass with each of your next few meals or breaks.',
        why: `${waterL.toFixed(1)} L of ${TARGETS.waterTargetL} L.`,
      });
    }
  }

  /* move ------------------------------------------------------------------- */

  const steps = todayRow?.activity.steps ?? null;
  const goal = TARGETS.stepGoal;
  if (steps !== null) {
    if (steps >= goal) {
      out.push({
        key: 'steps-done', area: 'Move', tone: 'done',
        text: 'Step goal done for today.',
        why: `${nf(steps)} steps.`,
      });
    } else if (!shiftToday && hour >= 12) {
      // Where a steady day would be by now, between 7am and 9pm.
      const expected = goal * Math.min(1, Math.max(0, (hour - 7) / 14));
      if (steps < expected * 0.8) {
        const minutes = Math.ceil((goal - steps) / 100 / 5) * 5; // about 100 steps a minute walking
        out.push({
          key: 'steps', area: 'Move', tone: easeOff ? 'ease' : 'do',
          text: minutes <= 60
            ? `A ${minutes}-minute walk would get you to ${nf(goal)} steps.`
            : `A 30-minute walk adds about 3,000 steps, taking you to ${nf(steps + 3000)}.`,
          why: `${nf(steps)} steps so far; a steady day would be near ${nf(Math.round(expected / 100) * 100)} by now.`,
        });
      }
    }
  }

  // Things to act on first, then holding back, then what is already done.
  const rank: Record<SuggestionTone, number> = { ease: 0, do: 1, done: 2 };
  const recoverFirst = (s: Suggestion) => (s.area === 'Recover' ? 0 : 1);
  return out
    .map((s, i) => ({ s, i }))
    .sort((a, b) => recoverFirst(a.s) - recoverFirst(b.s) || rank[a.s.tone] - rank[b.s.tone] || a.i - b.i)
    .slice(0, MAX)
    .map(({ s }) => s);
}
