'use client';

import {
  useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode,
} from 'react';
import {
  EXERCISE_GUIDE, MAJOR_MUSCLES, MUSCLE_NAMES, WEEKLY_SETS,
  type LiftHistory, type MuscleBalance, type MuscleGap, type MuscleKey, type MuscleMap,
} from './muscleMap';
import {
  BLUE, BLUE_FILL, CARD, GREEN, INK, MUTED, PINK, PINK_DEEP, PINK_LINE, PLUM, PLUM_SOFT, ROSE, RULE,
  RULE_SOFT, SOFT, TINT, TRACK, TRACK_PREV,
} from './palette';

/**
 * The body, drawn from the lift log.
 *
 * "Sessions" steps through every logged day: each muscle is filled by what that
 * session asked of it, and any movement opens to show its top set over time.
 * "7 days" and "28 days" turn the same figures into a balance check against the
 * 10–20 sets-a-week range, with what to add to close each gap and, for the week,
 * a comparison with the week before.
 *
 * Colours follow the dashboard's rule — violet is you, pink a personal best or
 * the previous period, blue the target — and every figure comes from `muscleMap.ts`.
 */

type View = 'session' | 'week' | 'month';
type Load = Record<MuscleKey, { primary: number; secondary: number }>;

const nf = (n: number, d = 0) =>
  n.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const kgf = (n: number) => nf(n, n % 1 ? 1 : 0);
const display = (size: number, color = INK): CSSProperties => ({
  fontFamily: 'var(--font-display)', fontSize: size, fontWeight: 400,
  letterSpacing: '-0.015em', lineHeight: 1, color,
});
const eyebrow: CSSProperties = { fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: MUTED };
const fmtDay = (iso: string, weekday = true) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', weekday
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short' });
const plainButton: CSSProperties = { background: 'none', border: RULE, cursor: 'pointer', color: SOFT, fontSize: 11 };

type Shape =
  | { k: MuscleKey; t: 'p'; d: string }
  | { k: MuscleKey; t: 'r'; x: number; y: number; w: number; h: number };

/**
 * The figures are drawn as the left half and mirrored, so both sides always
 * match. Coordinates are written x,y so the mirror is a single substitution.
 */
const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${200 - Number(x)},${y}`);
const both = (k: MuscleKey, d: string): Shape[] => [{ k, t: 'p', d }, { k, t: 'p', d: mirror(d) }];

/**
 * One silhouette for both views, drawn as a petite woman: shoulder-length
 * hair, narrow shoulders, a defined waist, wider hips and fuller thighs.
 * Each part is the left half; the right half is its mirror.
 */
const BODY_LEFT = [
  // Hair, behind the head, falling to the shoulders.
  'M100,9 C82,9 76,22 77,40 C77,56 75,68 80,78 L100,78 Z',
  // Torso: shoulder, waist, hip.
  'M100,61 L93,61 C88,66 78,68 70,72 C64,75 62,82 64,92 L68,104 C70,116 72,130 76,148 '
    + 'C78,160 66,176 63,198 C63,212 68,222 80,226 L100,228 Z',
  // Arm and hand.
  'M67,75 C57,79 53,92 52,108 L50,150 C48,170 46,190 46,206 C44,214 46,224 51,224 '
    + 'C56,224 57,214 56,206 C58,190 61,170 62,150 L68,104 Z',
  // Leg and foot.
  'M63,196 C61,230 68,270 76,300 C72,320 72,345 82,388 L80,402 C86,406 94,406 96,400 '
    + 'L95,388 C99,350 98,320 95,300 C98,270 100,245 100,226 Z',
];

const SILHOUETTE = (
  <>
    {BODY_LEFT.map((d) => (
      <g key={d}><path d={d} /><path d={mirror(d)} /></g>
    ))}
    <ellipse cx="100" cy="32" rx="17" ry="21" />
    <path d="M93,48 L107,48 L108,64 L92,64 Z" />
  </>
);

/**
 * Muscles follow the anatomy rather than simple blobs: the pec fans from the
 * breastbone to the armpit, the quads split into their three visible heads,
 * the hamstrings and calves into two, and the traps run as a kite down the
 * upper back. Several shapes can share one muscle key; they light together.
 */
const ABS: Shape[] = [
  ...[0, 1, 2].flatMap((row) => [
    { k: 'abs' as MuscleKey, t: 'r' as const, x: 91.5, y: 114 + row * 18, w: 7.5, h: 15.5 },
    { k: 'abs' as MuscleKey, t: 'r' as const, x: 101, y: 114 + row * 18, w: 7.5, h: 15.5 },
  ]),
  // The lower rectus narrows towards the pubis.
  ...both('abs', 'M91.5,168 L99,168 L99,204 C96,204 93,198 92,190 Z'),
];

const FRONT: Shape[] = [
  // Deltoid: front head over the shoulder, side head on the outer arm.
  ...both('deltsFront', 'M80,71 C72,70 64,74 61,82 C60,92 60,102 58,112 C63,104 68,96 72,88 C76,82 80,77 80,71 Z'),
  ...both('deltsSide', 'M61,80 C56,84 53,92 53,102 C54,108 56,111 58,112 C59,102 59,90 63,80 Z'),
  // Pec major: breastbone to collarbone to the armpit.
  ...both('chest', 'M98,77 C92,75 86,75 81,76 C76,82 72,88 68,98 C74,107 86,112 98,108 Z'),
  ...both('biceps', 'M60,112 C55,120 53,132 54,144 C55,148 58,150 60,148 C63,140 65,126 64,114 C63,111 61,110 60,112 Z'),
  ...both('forearms', 'M50,154 C48,166 47,182 48,198 L54,200 C55,186 58,170 61,155 C57,152 53,152 50,154 Z'),
  ...ABS,
  // External oblique: ribs down the waist to the hip bone.
  ...both('obliques', 'M70,112 C72,128 76,140 76,150 C75,165 71,178 69,190 C76,194 84,198 89,204 L89,120 C83,116 76,113 70,112 Z'),
  // Quads: vastus lateralis, rectus femoris, and the vastus medialis teardrop.
  ...both('quads', 'M64,212 C61,240 64,272 74,302 L80,296 C77,268 74,240 72,212 Z'),
  ...both('quads', 'M74,212 C72,240 76,268 81,294 L86,290 C89,264 89,236 84,214 C81,211 77,211 74,212 Z'),
  ...both('quads', 'M89,260 C86,272 85,286 88,298 C93,302 96,298 96,290 C96,278 94,268 89,260 Z'),
  ...both('adductors', 'M88,224 C90,232 92,246 90,258 C93,252 97,244 99,232 L100,228 C96,226 92,225 88,224 Z'),
  // Calves from the front: the inner gastrocnemius and the outer edge.
  ...both('calves', 'M88,316 C94,326 97,342 95,362 C91,358 87,350 85,340 C84,330 85,322 88,316 Z'),
  ...both('calves', 'M75,318 C71,332 72,350 78,368 C81,356 83,340 82,324 C80,320 77,318 75,318 Z'),
];

const BACK: Shape[] = [
  // Trapezius: a kite from the neck to the shoulders and down the spine.
  ...both('traps', 'M100,50 L95,52 C92,62 82,68 68,76 C72,82 80,86 88,92 C92,104 96,118 100,132 Z'),
  ...both('deltsRear', 'M68,76 C61,78 56,86 54,98 C55,106 57,110 59,112 C62,104 66,96 72,90 C74,84 72,79 68,76 Z'),
  // Mid back: rhomboids and the muscles over the shoulder blade.
  ...both('midBack', 'M72,92 C76,90 84,92 88,96 C88,106 86,114 82,120 C77,116 72,108 71,100 Z'),
  // Lats: from the armpit, down the flank, into the lower back.
  ...both('lats', 'M70,108 C71,124 74,138 77,150 C80,162 86,170 93,174 L93,140 C90,130 86,124 84,122 C80,120 76,114 70,108 Z'),
  ...both('triceps', 'M56,110 C52,120 51,134 53,146 C56,150 60,150 62,146 C64,134 65,120 64,112 C61,108 58,108 56,110 Z'),
  ...both('forearms', 'M50,154 C48,166 47,182 48,198 L54,200 C55,186 58,170 61,155 C57,152 53,152 50,154 Z'),
  // Lower back: the erector columns either side of the spine.
  ...both('lowerBack', 'M93,140 C92,156 92,176 94,196 L99,196 L99,136 C97,136 95,137 93,140 Z'),
  // Glutes, each its own muscle: medius at the top of the hip; minimus, which
  // lies deep under medius, shown on the outer hip; maximus below.
  ...both('glutesMed', 'M66,182 C72,176 82,176 90,182 C86,188 78,194 67,199 C64,194 64,188 66,182 Z'),
  ...both('glutesMin', 'M64,200 C66,195 70,193 73,195 C70,202 68,211 68,221 C65,215 63,207 64,200 Z'),
  ...both('glutesMax', 'M74,199 C80,194 88,190 98,192 C99,206 99,220 96,230 C88,234 76,232 70,224 C69,216 71,206 74,199 Z'),
  // Hamstrings: biceps femoris on the outside, semitendinosus on the inside.
  ...both('hamstrings', 'M66,236 C64,260 68,284 76,304 L84,300 C82,276 80,254 80,236 Z'),
  ...both('hamstrings', 'M82,236 C84,258 86,280 86,302 L92,300 C95,276 97,254 97,238 Z'),
  // Calves: the two heads of the gastrocnemius, the inner one lower.
  ...both('calves', 'M76,318 C72,330 73,346 78,358 C82,352 85,340 86,328 C84,322 80,318 76,318 Z'),
  ...both('calves', 'M88,318 C86,330 86,346 89,364 C93,358 97,344 96,330 C95,322 92,318 88,318 Z'),
];

/** Sets a week against the 10–20 range: the band is the target, the bar is you, the tick last week. */
function RangeBar({ value, prev }: { value: number; prev?: number }) {
  const max = 26;
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: 8, background: TRACK }}>
      <span style={{ position: 'absolute', top: 0, bottom: 0, left: pct(WEEKLY_SETS.low), width: `calc(${pct(WEEKLY_SETS.high)} - ${pct(WEEKLY_SETS.low)})`, background: BLUE_FILL, borderLeft: `1px solid ${BLUE}`, borderRight: `1px solid ${BLUE}` }} />
      <span style={{ position: 'absolute', top: 2, bottom: 2, left: 0, width: pct(value), background: value >= WEEKLY_SETS.low ? PLUM : PLUM_SOFT, transition: 'width .3s' }} />
      {prev !== undefined && prev > 0 && (
        <span style={{ position: 'absolute', top: -3, bottom: -3, left: pct(prev), width: 2, marginLeft: -1, background: PINK }} />
      )}
    </div>
  );
}

/** A movement's top set across every session it was logged, placed by date rather than by index. */
function LiftChart({ h, next }: { h: LiftHistory; next: string | null }) {
  const pts = h.points;
  const W = 520;
  const H = 130;
  const pad = { l: 34, r: 12, t: 14, b: 22 };
  const t0 = new Date(`${pts[0].date}T12:00:00`).getTime();
  const t1 = new Date(`${pts[pts.length - 1].date}T12:00:00`).getTime();
  // Scaled to the top sets alone: the estimated 1RM runs far higher and would
  // flatten the line that matters into the bottom of the chart.
  const minKg = Math.min(...pts.map((p) => p.topSetKg));
  const maxKg = Math.max(...pts.map((p) => p.topSetKg));
  const spread = Math.max(maxKg - minKg, maxKg * 0.1, 2);
  const lo = Math.max(0, minKg - spread * 0.4);
  const hi = maxKg + spread * 0.5;
  const x = (d: string) => pts.length === 1 || t1 === t0
    ? (pad.l + W - pad.r) / 2
    : pad.l + ((new Date(`${d}T12:00:00`).getTime() - t0) / (t1 - t0)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
  const line = (f: (p: typeof pts[number]) => number) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(f(p)).toFixed(1)}`).join(' ');
  const ticks = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v));

  return (
    <div style={{ marginTop: 12, padding: '14px 14px 10px', background: TINT, border: RULE_SOFT }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 11.5, color: SOFT, marginBottom: 6 }}>
        <span>
          <span style={{ color: PLUM }}>● top set</span>
          <span style={{ color: PINK, marginLeft: 12 }}>● PB</span>
        </span>
        <span>Best {kgf(h.bestKg)} kg · est. 1RM {kgf(Math.round(h.bestE1rm))} kg</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        aria-label={`${h.name}: top set across ${pts.length} session${pts.length === 1 ? '' : 's'}, best ${kgf(h.bestKg)} kilos`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={TRACK_PREV} strokeWidth={0.5} />
            <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" fontSize={9} fill={MUTED}>{v}</text>
          </g>
        ))}
        {pts.length > 1 && <path d={line((p) => p.topSetKg)} fill="none" stroke={PLUM} strokeWidth={2} />}
        {pts.map((p, i) => {
          const cx = x(p.date);
          const anchor = pts.length === 1 ? 'middle' : i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
          return (
            <g key={p.date}>
              <circle cx={cx} cy={y(p.topSetKg)} r={p.pb ? 5.5 : 4} fill={p.pb ? PINK : PLUM} stroke={CARD} strokeWidth={1.5}>
                <title>{`${fmtDay(p.date)}: ${kgf(p.topSetKg)} kg × ${p.topReps} · est. 1RM ${kgf(Math.round(p.e1rmKg))} kg${p.pb ? ' · PB' : ''}`}</title>
              </circle>
              <text x={cx} y={y(p.topSetKg) - 10} textAnchor={anchor} fontSize={10} fill={p.pb ? PINK_DEEP : INK}>
                {kgf(p.topSetKg)}×{p.topReps}
              </text>
            </g>
          );
        })}
        <text x={pad.l} y={H - 4} fontSize={9} fill={MUTED}>{fmtDay(pts[0].date, false)}</text>
        {pts.length > 1 && <text x={W - pad.r} y={H - 4} fontSize={9} fill={MUTED} textAnchor="end">{fmtDay(pts[pts.length - 1].date, false)}</text>}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 11.5, marginTop: 6 }}>
        <span style={{ color: MUTED, fontStyle: 'italic' }}>
          {pts.length === 1 ? 'First session in the log — the line starts with the next one.' : `${pts.length} sessions logged`}
        </span>
        {next && <span style={{ color: BLUE }}>Next time: {next}</span>}
      </div>
    </div>
  );
}

export default function MuscleMapPanel({ m, vitals = {}, prKeys, onOpenDay, children }: {
  m: MuscleMap;
  /** `exercise|date` for every session that beat all earlier ones, by estimated 1RM. One rule, shared with the PR banner. */
  prKeys?: Set<string>;
  vitals?: Record<string, { min: number | null; kcal: number | null; hr: number | null }>;
  onOpenDay?: (date: string) => void;
  children?: ReactNode;
}) {
  const [view, setView] = useState<View>('session');
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState<MuscleKey | null>(null);
  const [held, setHeld] = useState<MuscleKey | null>(null);
  const [openEx, setOpenEx] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const sel = held ?? hover;

  const raw = m.sessions[Math.min(idx, Math.max(0, m.sessions.length - 1))];
  const s = raw && prKeys ? (() => {
    const exercises = raw.exercises.map((e) => {
      const pb = prKeys.has(`${e.key}|${raw.date}`);
      return { ...e, pb, firstLog: e.firstLog && !pb };
    });
    return { ...raw, exercises, totals: { ...raw.totals, pbs: exercises.filter((e) => e.pb).length } };
  })() : raw;
  const bal: MuscleBalance | null = view === 'week' ? m.balance.week : view === 'month' ? m.balance.month : null;
  const prev = view === 'week' && compare ? m.balance.prevWeek : null;
  const load: Load | null = s?.load ?? null;

  const role = (k: MuscleKey) => (!load ? 'rest' : load[k].primary ? 'primary' : load[k].secondary ? 'secondary' : 'rest');
  const cls = (k: MuscleKey) => {
    if (bal) return { none: '', under: 's', in: 'p', over: 'p' }[bal.status[k]];
    return { primary: 'p', secondary: 's', rest: '' }[role(k)];
  };
  const describe = (k: MuscleKey) => {
    if (bal) return bal.perWeek[k] ? `${nf(bal.perWeek[k], 1)} sets a week` : 'not trained';
    return role(k) === 'primary' ? `worked, ${load![k].primary} sets` : role(k) === 'secondary' ? 'helped' : 'rested';
  };
  const toggle = (k: MuscleKey) => setHeld((h) => (h === k ? null : k));
  const reset = () => { setHeld(null); setHover(null); setOpenEx(null); };
  const switchView = (v: View) => { setView(v); reset(); };
  const goTo = (i: number) => { setIdx(Math.max(0, Math.min(m.sessions.length - 1, i))); reset(); };

  const list = !s ? [] : sel ? s.exercises.filter((e) => e.primary.includes(sel) || e.secondary.includes(sel)) : s.exercises;
  const vit = s ? vitals[s.date] : undefined;
  // The heaviest set is the one the chips light up, as on the gym floor.
  const kgOf = (label: string) => Number((/([\d.]+)\s*kg/.exec(label) ?? [])[1] ?? 0);
  const repsOf = (label: string) => Number((/[×x]\s*(\d+)/.exec(label) ?? [])[1] ?? 0);
  // Heaviest weight wins; at the same weight, the most reps; on a full tie, the first.
  const topIndex = (sets: Array<{ label: string }>) => sets.reduce((best, st, i) => {
    const kg = kgOf(st.label), bk = kgOf(sets[best].label);
    return kg > bk || (kg === bk && repsOf(st.label) > repsOf(sets[best].label)) ? i : best;
  }, 0);

  const figure = (shapes: Shape[], label: string) => (
    <figure>
      <svg viewBox="0 0 200 420" role="group" aria-label={`${label} of body`}>
        <g className="mm-base">{SILHOUETTE}</g>
        {shapes.map((sh, i) => {
          const k = sh.k;
          const common = {
            className: `mm-m ${cls(k)}${sel === k ? ' sel' : ''}`,
            tabIndex: 0,
            role: 'button',
            'aria-pressed': held === k,
            'aria-label': `${MUSCLE_NAMES[k]}, ${describe(k)}`,
            onPointerEnter: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHover(k); },
            onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') setHover(null); },
            onClick: () => toggle(k),
            onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(k); } },
          };
          return sh.t === 'r'
            ? <rect key={`${k}-${i}`} {...common} x={sh.x} y={sh.y} width={sh.w} height={sh.h} rx={4} />
            : <path key={`${k}-${i}`} {...common} d={sh.d} />;
        })}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );

  const legend = bal
    ? [['10+ sets a week', 'p'], ['Under 10', 's'], ['None', '']]
    : [['Primary', 'p'], ['Secondary', 's'], ['Rest', '']];

  const tons = (kg: number) => (kg >= 1000 ? `${nf(kg / 1000, 1)} t` : `${nf(kg)} kg`);
  const stats: Array<[string, string, boolean?]> = bal
    ? [['Sessions', nf(bal.sessions)], ['Sets', nf(bal.sets)], ['Moved', tons(bal.volumeKg)], ['In range', `${bal.inRange}/${MAJOR_MUSCLES.length}`]]
    : s ? [
      ['Sets', nf(s.totals.sets)],
      ['Moved', tons(s.totals.volumeKg)],
      ['PRs', nf(s.totals.pbs), s.totals.pbs > 0],
      ...(vit?.min ? [['Min', nf(Math.round(vit.min))] as [string, string]] : []),
      ...(vit?.kcal ? [['kcal', nf(Math.round(vit.kcal))] as [string, string]] : []),
      ...(vit?.hr ? [['Avg HR', nf(Math.round(vit.hr))] as [string, string]] : []),
    ] : [];

  const tabs: Array<[View, string]> = [['session', 'Sessions'], ['week', '7 days'], ['month', '28 days']];
  const maxVol = s ? Math.max(1, ...s.exercises.map((e) => e.volumeKg)) : 1;

  return (
    <section className="mm" aria-labelledby="muscle-map-title">
      <div className="mm-head">
        <div style={{ minWidth: 0 }}>
          <div className="mm-label">
            {bal ? `${fmtDay(bal.from, false)} – ${fmtDay(bal.to, false)} · sets per week`
              : s ? `${idx === 0 ? 'Last session' : 'Session'} · ${fmtDay(s.date)}` : 'Last session'}
          </div>
          <h2 id="muscle-map-title" className="mm-title">{bal ? 'How it balances' : s ? s.name : 'What it hit'}</h2>
        </div>
        {!m.empty && (
          <div className="mm-tabs" role="tablist" aria-label="Muscle map period">
            {tabs.map(([v, label]) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => switchView(v)}>{label}</button>
            ))}
          </div>
        )}
      </div>

      {!m.empty && (
        <div className="mm-stats">
          {stats.map(([l, val, hot]) => (
            <div key={l} className={`mm-stat${hot ? ' hot' : ''}`}><span>{l}</span><b>{val}</b></div>
          ))}
        </div>
      )}

      {!m.empty && view === 'session' && m.sessions.length > 1 && (
        <div className="mm-steps" aria-label="Choose a session">
          <button type="button" onClick={() => goTo(idx + 1)} disabled={idx >= m.sessions.length - 1} aria-label="Earlier session">‹</button>
          {m.sessions.slice(0, 8).map((ss, i) => (
            <button key={ss.date} type="button" onClick={() => goTo(i)} aria-pressed={i === idx} title={`${ss.name} · ${ss.totals.sets} sets`}>
              {fmtDay(ss.date, false)}
            </button>
          ))}
          <button type="button" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label="Later session">›</button>
          {s && onOpenDay && <button type="button" className="mm-day" onClick={() => onOpenDay(s.date)}>Whole day →</button>}
        </div>
      )}

      {view === 'week' && !m.empty && (
        <label className="mm-compare">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
          Compare with the 7 days before
        </label>
      )}

      {m.empty ? (
        <p className="mm-note" style={{ marginTop: 20 }}>Nothing in the lift log yet. Once Everfit syncs a session, the muscles it worked light up here.</p>
      ) : (
        <>
          <div className="mm-split">
            <div className="mm-bodies">
              <div className={`mm-figs${sel ? ' dimmed' : ''}`}>
                {figure(FRONT, 'Front')}
                {figure(BACK, 'Back')}
              </div>
              <div className="mm-legend">
                {legend.map(([l, c]) => <span key={l} className={c}>{l}</span>)}
              </div>
            </div>

            <div className="mm-detail" aria-live="polite">
              {bal ? (
                <BalanceList bal={bal} prev={prev} sel={sel} held={held} onPick={toggle} onClear={() => setHeld(null)} />
              ) : s && (
                <>
                  <div className="mm-dhead">
                    <div>
                      <div className="mm-label mm-label-dim">
                        {sel ? (role(sel) === 'primary' ? 'Primary' : role(sel) === 'secondary' ? 'Secondary' : 'Rested') : 'Hover a muscle'}
                      </div>
                      <h3>{sel ? MUSCLE_NAMES[sel] : 'What today hit'}</h3>
                    </div>
                    {held ? <button type="button" className="mm-clear" onClick={() => setHeld(null)}>Show all</button>
                      : s.totals.pbs > 0 && <span className="mm-pbs">{s.totals.pbs} PR{s.totals.pbs === 1 ? '' : 's'}</span>}
                  </div>

                  {sel && !list.length && <p className="mm-note">Nothing in this session worked the {MUSCLE_NAMES[sel].toLowerCase()}.</p>}

                  {list.map((e) => {
                    const open = openEx === e.id;
                    const h = m.history[e.key];
                    const top = topIndex(e.sets);
                    return (
                      <div key={e.id} className="mm-ex">
                        <div className="mm-exh">
                          <button type="button" aria-expanded={open} onClick={() => setOpenEx(open ? null : e.id)}>
                            {e.name}
                            {sel && <span className={`mm-role ${e.primary.includes(sel) ? 'p' : 's'}`}>{e.primary.includes(sel) ? 'primary' : 'secondary'}</span>}
                          </button>
                          {e.pb ? <span className="mm-badge">PR {e.sets[top].label} ★</span>
                            : e.firstLog ? <span className="mm-badge mm-badge-dim">First log</span> : null}
                        </div>
                        <div className="mm-chips">
                          {e.sets.map((st, i) => (
                            <span key={i} className={`mm-chip${i === top ? ' top' : ''}${st.pb ? ' pb' : ''}`}>{st.label}</span>
                          ))}
                        </div>
                        <p className="mm-note">
                          {e.pb ? `New best: beats every earlier session. Est. 1RM ${nf(e.e1rmKg)} kg.`
                            : e.firstLog ? `First time logged — nothing to beat yet. Est. 1RM ${nf(e.e1rmKg)} kg.`
                              : `Est. 1RM ${nf(e.e1rmKg)} kg · ${nf(e.volumeKg)} kg moved.`}
                          {e.next && idx === 0 && <span className="mm-next"> Next time: {e.next}</span>}
                        </p>
                        {open && h && <LiftChart h={h} next={idx === 0 ? e.next : null} />}
                      </div>
                    );
                  })}
                  {!sel && <p className="mm-note">Hover any muscle (or tap it on your phone) to see its sets and PRs. Tap a lift for its history.</p>}
                </>
              )}
            </div>
          </div>

          {view === 'week' && m.gaps.length > 0 && <Gaps gaps={m.gaps} onPick={toggle} />}

          {!bal && s && (
            <div className="mm-sets">
              <div className="mm-label mm-label-dim">Every set</div>
              {s.exercises.map((e) => {
                const top = topIndex(e.sets);
                const thick = 6 + Math.round((e.volumeKg / maxVol) * 16);
                return (
                  <div key={e.id} className="mm-srow">
                    <div>
                      <strong>{e.name}</strong>
                      <span>{e.volumeKg ? `${nf(e.volumeKg)} kg` : `${e.sets.length} sets`}</span>
                    </div>
                    <div className="mm-bars" role="img" aria-label={e.sets.map((st) => st.label).join('; ')}>
                      {e.sets.map((st, i) => (
                        <span key={i} title={st.label} className={i === top ? 'top' : undefined} style={{ height: thick }} />
                      ))}
                    </div>
                    <div className="mm-top">top {e.sets[top]?.label ?? '—'}</div>
                  </div>
                );
              })}
            </div>
          )}

          {!bal && s && s.unmatched.length > 0 && (
            <p className="mm-note">Not drawn on the body: {s.unmatched.join(', ')} — the name did not match a known movement.</p>
          )}

          {bal && (
            <p className="mm-note" style={{ marginTop: 16 }}>
              {`Sets per week: a set where the muscle did the work counts 1, a set where it helped counts half. Around ${WEEKLY_SETS.low}–${WEEKLY_SETS.high} sets a week is the range most hypertrophy guidance works to.${bal.coveredDays < bal.days ? ` The lift log only reaches back ${bal.coveredDays} days, so this averages over those.` : ''}`}
            </p>
          )}
        </>
      )}
      <ExerciseGuide />
      {children}
    </section>
  );
}

const ACRONYMS = new Set(['rdl', 'ohp', 'ghr']);
/** "pull-up", "pull up" and "pullup" read as one name; short forms stay in capitals. */
const guideNames = (keys: string[]) => {
  const seen = new Set<string>();
  return keys.filter((k) => {
    const flat = k.replace(/[\s-]/g, '');
    if (seen.has(flat)) return false;
    seen.add(flat);
    return true;
  }).map((k) => (ACRONYMS.has(k) ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1)));
};

/**
 * The matching rules written out, so it is clear which muscles each exercise
 * counts towards. Generated from the same rules the map uses, so it can't drift.
 */
function ExerciseGuide() {
  return (
    <details className="tr-fold mm-guide" style={{ borderTop: RULE, marginTop: 24 }}>
      <summary style={{
        display: 'flex', alignItems: 'baseline', gap: 14, padding: '18px 0', cursor: 'pointer', listStyle: 'none',
      }}>
        <span className="tr-fold-mark" aria-hidden="true" style={{ fontSize: 14, color: MUTED, width: 12 }}>+</span>
        <span style={{ fontSize: 15, color: INK }}>What each exercise works</span>
      </summary>
      <div className="tr-fold-body" style={{ paddingBottom: 24 }}>
        <p className="mm-note" style={{ margin: '0 0 14px' }}>
          The map reads the name you log. If it contains one of these words, each set counts 1 for the muscles
          that do the work and half for the ones that help. The first match in this list wins.
        </p>
        <div role="table" aria-label="What each exercise works" style={{ borderTop: RULE_SOFT }}>
          <div role="row" style={{
            display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr)', gap: 12,
            padding: '8px 0', borderBottom: RULE_SOFT, ...eyebrow,
          }}>
            <span role="columnheader">Exercise name contains</span>
            <span role="columnheader">Does the work</span>
            <span role="columnheader">Helps</span>
          </div>
          {EXERCISE_GUIDE.map((g) => (
            <div key={g.names.join()} role="row" style={{
              display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr)', gap: 12,
              padding: '10px 0', borderBottom: RULE_SOFT, fontSize: 12.5, lineHeight: 1.5,
            }}>
              <span role="cell" style={{ color: INK }}>{guideNames(g.names).join(', ')}</span>
              <span role="cell" style={{ color: PLUM }}>{g.primary.join(', ')}</span>
              <span role="cell" style={{ color: SOFT }}>{g.secondary.join(', ') || '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

function ClearButton({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} style={{ ...plainButton, padding: '6px 12px' }}>Show all</button>;
}

/** What to add this week to bring each short muscle up to the floor of the range. */
function Gaps({ gaps, onPick }: { gaps: MuscleGap[]; onPick: (k: MuscleKey) => void }) {
  return (
    <div style={{ marginTop: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', borderBottom: RULE, paddingBottom: 10 }}>
        <div style={eyebrow}>Fill the gaps this week</div>
        <div style={{ fontSize: 11, color: MUTED }}>sets to reach {WEEKLY_SETS.low} a week · movements you already do first</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '0 28px' }}>
        {gaps.map((g) => (
          <button key={g.muscle} type="button" onClick={() => onPick(g.muscle)} style={{
            display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 0', background: 'none', border: 'none',
            borderBottom: RULE_SOFT, cursor: 'pointer', textAlign: 'left',
          }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: 10, width: '100%' }}>
              <span style={{ fontSize: 13.5, color: INK }}>{MUSCLE_NAMES[g.muscle]}</span>
              <span style={{ fontSize: 12.5, color: BLUE, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                +{g.need} set{g.need === 1 ? '' : 's'}
              </span>
            </span>
            <span style={{ fontSize: 11.5, color: SOFT, lineHeight: 1.5 }}>{g.options.join(' · ') || 'Indirect work only so far'}</span>
            <span style={{ fontSize: 10.5, color: MUTED }}>now {nf(g.perWeek, 1)} a week</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The balance view's right-hand column: every major muscle against the range, or one muscle's sources. */
function BalanceList({ bal, prev, sel, held, onPick, onClear }: {
  bal: MuscleBalance; prev: MuscleBalance | null; sel: MuscleKey | null; held: MuscleKey | null;
  onPick: (k: MuscleKey) => void; onClear: () => void;
}) {
  const extra = (Object.keys(MUSCLE_NAMES) as MuscleKey[])
    .filter((k) => !MAJOR_MUSCLES.includes(k) && bal.perWeek[k] > 0);
  const rows = [...MAJOR_MUSCLES].sort((a, b) => bal.perWeek[b] - bal.perWeek[a]).concat(extra);
  const prevEmpty = prev !== null && prev.sets === 0;
  const delta = (k: MuscleKey) => {
    if (!prev || prevEmpty) return null;
    const d = Math.round((bal.perWeek[k] - prev.perWeek[k]) * 10) / 10;
    if (!d) return <span style={{ color: MUTED }}>±0</span>;
    return <span style={{ color: d > 0 ? GREEN : ROSE }}>{d > 0 ? '+' : '−'}{nf(Math.abs(d), 1)}</span>;
  };

  if (sel) {
    const w = bal.perWeek[sel];
    const src = bal.contributors[sel];
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, borderBottom: RULE, paddingBottom: 12 }}>
          <div>
            <div style={eyebrow}>{w >= WEEKLY_SETS.low ? 'In range' : w ? 'Under range' : 'Not trained'}</div>
            <div style={{ ...display(22), marginTop: 6 }}>{MUSCLE_NAMES[sel]}</div>
          </div>
          {held && <ClearButton onClick={onClear} />}
        </div>
        <div style={{ padding: '16px 0', borderBottom: RULE_SOFT }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, color: SOFT, marginBottom: 8 }}>
            <span>{nf(w, 1)} sets a week {delta(sel) && <>· {delta(sel)} on the week before</>}</span>
            <span style={{ color: BLUE }}>target {WEEKLY_SETS.low}–{WEEKLY_SETS.high}</span>
          </div>
          <RangeBar value={w} prev={prev && !prevEmpty ? prev.perWeek[sel] : undefined} />
        </div>
        {src.length ? src.map((c) => (
          <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: RULE_SOFT, fontSize: 13 }}>
            <span style={{ color: INK }}>
              {c.name}
              <span style={{ ...eyebrow, fontSize: 9, marginLeft: 8, color: c.role === 'primary' ? PLUM : MUTED }}>
                {c.role === 'primary' ? 'worked' : 'helped'}
              </span>
            </span>
            <span style={{ color: SOFT, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{c.sets} sets</span>
          </div>
        )) : (
          <p style={{ fontSize: 13, color: MUTED, fontStyle: 'italic', margin: '16px 0 0' }}>
            Nothing in these {bal.days} days trained the {MUSCLE_NAMES[sel].toLowerCase()}.
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <div style={{ borderBottom: RULE, paddingBottom: 12 }}>
        <div style={eyebrow}>Tap a muscle for its sources</div>
        <div style={{ ...display(22), marginTop: 6 }}>
          {bal.under.length ? <>Under <em>{WEEKLY_SETS.low}</em> sets a week</> : 'Every major muscle in range'}
        </div>
        {bal.under.length > 0 && (
          <p style={{ fontSize: 13, color: SOFT, margin: '8px 0 0', lineHeight: 1.6 }}>
            {bal.under.map((k) => MUSCLE_NAMES[k]).join(', ')}
          </p>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 10.5, padding: '10px 0 2px' }}>
        <span style={{ color: prev ? PINK_DEEP : 'transparent' }}>
          {prev ? (prevEmpty ? `Nothing logged ${fmtDay(prev.from, false)}–${fmtDay(prev.to, false)} to compare` : 'pink tick = the week before') : '.'}
        </span>
        <span style={{ color: BLUE }}>blue band = {WEEKLY_SETS.low}–{WEEKLY_SETS.high} sets a week</span>
      </div>
      {rows.map((k) => (
        <button key={k} type="button" onClick={() => onPick(k)} style={{
          display: 'grid', gridTemplateColumns: `110px 1fr 44px${prev && !prevEmpty ? ' 40px' : ''}`, gap: 12, alignItems: 'center', width: '100%',
          padding: '9px 0', background: 'none', border: 'none', borderBottom: RULE_SOFT, cursor: 'pointer', textAlign: 'left',
        }}>
          <span style={{ fontSize: 12.5, color: MAJOR_MUSCLES.includes(k) ? INK : MUTED }}>{MUSCLE_NAMES[k]}</span>
          <RangeBar value={bal.perWeek[k]} prev={prev && !prevEmpty ? prev.perWeek[k] : undefined} />
          <span style={{ fontSize: 12, color: SOFT, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
            {bal.perWeek[k] ? nf(bal.perWeek[k], 1) : '—'}
          </span>
          {prev && !prevEmpty && <span style={{ fontSize: 11.5, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{delta(k)}</span>}
        </button>
      ))}
      {prev && !prevEmpty && (
        <p style={{ fontSize: 11, color: PINK_LINE, margin: '10px 0 0' }}>
          {fmtDay(prev.from, false)}–{fmtDay(prev.to, false)}: {prev.sessions} session{prev.sessions === 1 ? '' : 's'}, {nf(prev.sets)} sets
        </p>
      )}
    </>
  );
}
