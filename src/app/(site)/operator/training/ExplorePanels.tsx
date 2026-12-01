'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { TrainingVals } from './logic';
import {
  AMBER, BLUE, BLUE_FILL, BLUE_LINE, CARD, GREEN, INK, MUTED, ON_ACCENT, PAPER, PINK, PLUM,
  PLUM_FILL, PLUM_SOFT, ROSE, RULE, RULE_SOFT, SOFT, TINT,
} from './palette';

/**
 * The exploring screens and the day panel.
 *
 * Every chart here is plain SVG drawn in the page's own tokens, so it follows
 * the theme, and every point that stands for a day opens that day in full.
 */

const eyebrow: CSSProperties = { fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: MUTED };
const card: CSSProperties = { border: RULE, background: CARD };
const display = (size: number, color = INK): CSSProperties => ({
  fontFamily: 'var(--font-display)', fontSize: size, fontWeight: 400, letterSpacing: '-0.015em', lineHeight: 1.1, color,
});
const AXIS = 'var(--tr-axis)';
const GRID = 'var(--tr-grid)';

const nf = (v: number, d = 0) => v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
const dateLabel = (d: string, year = false) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
const toT = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Round tick values across a range: 1, 2 or 5 times a power of ten. */
function ticks(min: number, max: number, count = 4): number[] {
  if (!(max > min)) return [min];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
const decimalsFor = (vals: number[]) => {
  const step = vals.length > 1 ? Math.abs(vals[1] - vals[0]) : 1;
  return step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
};

function Chips({ items, label }: { items: Array<{ label: string; active: boolean; go: () => void }>; label: string }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', border: RULE, background: CARD }}>
      {items.map((t) => (
        <button
          key={t.label} type="button" onClick={t.go} aria-pressed={t.active} className="hv-tab"
          style={{
            all: 'unset', cursor: 'pointer', padding: '7px 11px', fontSize: 11.5, letterSpacing: '0.04em',
            borderRight: RULE, background: t.active ? INK : 'transparent', color: t.active ? ON_ACCENT : SOFT,
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Heading({ title, aside }: { title: string; aside?: ReactNode }) {
  const words = title.split(' ');
  const last = words.pop();
  return (
    <div className="tr-head" style={{
      display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16,
      borderBottom: RULE, paddingBottom: 12, flexWrap: 'wrap',
    }}>
      <span className="tr-bar" aria-hidden="true" />
      <h2 style={{ ...display(24), margin: 0 }}>{words.length ? `${words.join(' ')} ` : ''}<em>{last}</em></h2>
      {aside && <span style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: MUTED }}>{aside}</span>}
    </div>
  );
}

function Stat({ label, value, sub, color = INK }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div style={{ padding: '16px 18px 16px 0' }}>
      <div style={eyebrow}>{label}</div>
      <div style={{ ...display(26, color), marginTop: 8 }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

const selectStyle: CSSProperties = {
  fontFamily: 'var(--font-body)', fontWeight: 300, fontSize: 13, padding: '8px 10px',
  border: RULE, background: CARD, color: INK, outline: 'none', borderRadius: 0, minWidth: 0, maxWidth: '100%',
};

/* ── the day panel ─────────────────────────────────────────────────────── */

export function DayPanel({ d }: { d: NonNullable<TrainingVals['dayDetail']> }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const { close, prev, next, canNext } = d;

  useEffect(() => { closeRef.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight' && canNext) next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, prev, next, canNext]);

  const grid = (items: Array<{ label: string; value: string }>) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', borderTop: RULE_SOFT }}>
      {items.map((m) => (
        <div key={m.label} style={{ padding: '12px 12px 12px 0' }}>
          <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED }}>{m.label}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: m.value === '—' ? MUTED : INK, marginTop: 5 }}>{m.value}</div>
        </div>
      ))}
    </div>
  );
  const navBtn: CSSProperties = { all: 'unset', cursor: 'pointer', padding: '7px 13px', fontSize: 15, color: SOFT };

  return (
    <>
      <div className="tr-drawer-scrim" onClick={close} aria-hidden="true" />
      <aside className="tr-drawer" role="dialog" aria-modal="false" aria-label={`Everything on ${d.label}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', border: RULE, background: CARD }}>
            <button type="button" onClick={prev} aria-label="Previous day" className="hv-tab" style={navBtn}>‹</button>
            <button
              type="button" onClick={next} disabled={!canNext} aria-label="Next day"
              className={canNext ? 'hv-tab' : undefined}
              style={{ ...navBtn, borderLeft: RULE, cursor: canNext ? 'pointer' : 'default', color: canNext ? SOFT : 'var(--tr-disabled)' }}
            >›</button>
          </div>
          <input
            type="date" value={d.date} max={new Date().toISOString().slice(0, 10)} aria-label="Jump to a day"
            onChange={(e) => d.jump(e.target.value)} style={{ ...selectStyle, padding: '6px 8px', fontSize: 12 }}
          />
          <button
            ref={closeRef} type="button" onClick={close} className="hv-tab"
            style={{ all: 'unset', cursor: 'pointer', padding: '6px 12px', fontSize: 11.5, color: SOFT, border: RULE, background: CARD }}
          >
            Close
          </button>
        </div>

        <div style={{ ...display(24), marginTop: 22 }}>{d.label}</div>
        {d.weightNote && <div style={{ fontSize: 12, color: SOFT, marginTop: 8 }}>{d.weightNote}</div>}
        <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>← → to step through days · Esc to close</div>

        <div style={{ ...eyebrow, marginTop: 24, marginBottom: 6 }}>The day</div>
        {grid(d.metrics)}
        <div style={{ ...eyebrow, marginTop: 20, marginBottom: 6 }}>Food and water</div>
        {grid(d.macros)}
        <div style={{ ...eyebrow, marginTop: 20, marginBottom: 6 }}>Sleep and body</div>
        {grid(d.body)}

        <div style={{ ...eyebrow, marginTop: 24, marginBottom: 6 }}>Training</div>
        <div style={{ borderTop: RULE_SOFT }}>
          {d.empty && <div style={{ fontSize: 12.5, color: MUTED, fontStyle: 'italic', padding: '12px 0' }}>Nothing logged on this day.</div>}
          {d.sessions.filter((s) => s.kind !== 'Lift').map((s) => (
            <div key={s.key} style={{ padding: '11px 0', borderBottom: RULE_SOFT }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 9 }}>
                <span style={{ width: 6, height: 6, flexShrink: 0, background: s.kind === 'Cardio' ? PINK : s.kind === 'Other' ? MUTED : PLUM }} />
                <span style={{ fontSize: 13, color: INK }}>{s.name}</span>
                {s.source && <span style={{ fontSize: 11, color: MUTED }}>{s.source}</span>}
              </div>
              <div style={{ fontSize: 12, color: SOFT, marginTop: 4, paddingLeft: 15 }}>{s.detail}</div>
            </div>
          ))}
          {d.liftRows.map((l) => (
            <div key={l.key} className={l.pr ? 'tr-pr-row' : undefined} style={{ padding: '11px 0', borderBottom: RULE_SOFT }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ fontSize: 13, color: INK }}>
                  {l.name}{l.pr && <span className="tr-pr-pill">PR</span>}
                </span>
                <span style={{ fontSize: 11.5, color: MUTED }}>{l.volume}</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                {l.sets.map((x, i) => (
                  <span key={i} style={{ fontSize: 11.5, color: SOFT, border: RULE, padding: '3px 7px' }}>{x}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
        {!d.empty && (
          <button
            type="button" onClick={d.openSessions} className="hv-tab"
            style={{ all: 'unset', cursor: 'pointer', marginTop: 16, padding: '6px 12px', fontSize: 11.5, color: PLUM, border: RULE, background: CARD }}
          >
            All sessions →
          </button>
        )}
      </aside>
    </>
  );
}

/* ── compare two things ────────────────────────────────────────────────── */

export function CompareScreen({ v }: { v: TrainingVals }) {
  const c = v.comparison;
  const [hover, setHover] = useState<string | null>(null);
  const W = 640, H = 380, L = 56, R = 16, T = 16, B = 44;

  const xs = c.points.map((p) => p.x);
  const ys = c.points.map((p) => p.y);
  const pad = (lo: number, hi: number) => { const s = (hi - lo) || Math.abs(hi) || 1; return [lo - s * 0.06, hi + s * 0.06]; };
  const [x0, x1] = xs.length ? pad(Math.min(...xs), Math.max(...xs)) : [0, 1];
  const [y0, y1] = ys.length ? pad(Math.min(...ys), Math.max(...ys)) : [0, 1];
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const xt = ticks(x0, x1); const yt = ticks(y0, y1, 5);
  const xd = decimalsFor(xt); const yd = decimalsFor(yt);
  const hp = c.points.find((p) => p.key === hover) ?? null;
  const tone = c.strength === 'strong' || c.strength === 'moderate' ? PLUM : c.strength === 'weak' ? AMBER : MUTED;

  return (
    <section style={{ marginTop: 40 }}>
      <Heading title="Compare two things" aside={c.n ? `${c.n} ${c.grain === 'day' ? 'days' : 'weeks'}` : undefined} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
        {c.presets.map((p) => (
          <button
            key={p.label} type="button" onClick={p.go} aria-pressed={p.active} className="hv-tab"
            style={{
              all: 'unset', cursor: 'pointer', padding: '7px 12px', fontSize: 12, border: RULE,
              background: p.active ? PLUM_FILL : CARD, color: p.active ? PLUM : SOFT,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', marginTop: 18 }}>
        <label style={{ display: 'grid', gap: 6, fontSize: 11, color: MUTED, flex: '1 1 200px' }}>
          <span style={{ ...eyebrow, color: PLUM }}>Across (X)</span>
          <select value={c.x.id} onChange={(e) => c.setX(e.target.value)} style={selectStyle}>
            {c.measures.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        <button
          type="button" onClick={c.swap} aria-label="Swap the two measures" className="hv-tab"
          style={{ all: 'unset', cursor: 'pointer', padding: '8px 12px', border: RULE, background: CARD, color: SOFT, fontSize: 13 }}
        >⇄</button>
        <label style={{ display: 'grid', gap: 6, fontSize: 11, color: MUTED, flex: '1 1 200px' }}>
          <span style={{ ...eyebrow, color: PINK }}>Up (Y)</span>
          <select value={c.y.id} onChange={(e) => c.setY(e.target.value)} style={selectStyle}>
            {c.measures.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12, alignItems: 'center' }}>
        <Chips items={c.grains} label="Grain" />
        <span style={{ fontSize: 11, color: MUTED }}>Y read</span>
        <Chips items={c.lags} label="How much later Y is read" />
        <Chips items={c.windows} label="How far back" />
      </div>

      <div style={{ ...card, marginTop: 20, padding: '22px 24px' }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'baseline', flexWrap: 'wrap' }}>
          {c.r !== null && (
            <span style={{ ...display(30, tone) }}>
              {c.r >= 0 ? '+' : '−'}{nf(Math.abs(c.r), 2)}
            </span>
          )}
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: INK, flex: '1 1 300px', textWrap: 'pretty' }}>{c.read}</p>
        </div>
        {c.caveat && <div style={{ fontSize: 11.5, color: MUTED, marginTop: 8, fontStyle: 'italic' }}>{c.caveat}</div>}

        {c.points.length > 0 && (
          <div style={{ position: 'relative', marginTop: 16 }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
              aria-label={`Scatter of ${c.x.label} against ${c.y.label}, ${c.n} points`}>
              {yt.map((t) => (
                <g key={`y${t}`}>
                  <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={GRID} strokeWidth={0.5} />
                  <text x={L - 8} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{nf(t, yd)}</text>
                </g>
              ))}
              {xt.map((t) => (
                <text key={`x${t}`} x={sx(t)} y={H - B + 16} textAnchor="middle" fontSize={10} fill={MUTED}>{nf(t, xd)}</text>
              ))}
              <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={AXIS} strokeWidth={0.75} />
              {y0 < 0 && y1 > 0 && <line x1={L} x2={W - R} y1={sy(0)} y2={sy(0)} stroke={AXIS} strokeWidth={0.75} strokeDasharray="3 3" />}
              <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize={10.5} fill={PLUM}>{c.x.label} ({c.x.unit})</text>
              <text x={12} y={(T + H - B) / 2} textAnchor="middle" fontSize={10.5} fill={PINK}
                transform={`rotate(-90 12 ${(T + H - B) / 2})`}>{c.y.label} ({c.y.unit})</text>

              {c.slope !== null && c.intercept !== null && c.strength !== 'none' && (
                <line
                  x1={sx(x0)} y1={sy(c.intercept + c.slope * x0)} x2={sx(x1)} y2={sy(c.intercept + c.slope * x1)}
                  stroke={BLUE} strokeWidth={1.25} strokeDasharray="5 4"
                />
              )}
              {c.points.map((p, i) => {
                const age = c.points.length > 1 ? i / (c.points.length - 1) : 1;
                return (
                  <circle
                    key={p.key} cx={sx(p.x)} cy={sy(p.y)} r={hover === p.key ? 6 : 4.25}
                    fill={PLUM} fillOpacity={0.25 + 0.6 * age} stroke={hover === p.key ? INK : 'none'}
                    style={{ cursor: 'pointer' }} tabIndex={0} role="button"
                    aria-label={`${p.label}: ${nf(p.x, c.x.decimals)} ${c.x.unit}, ${nf(p.y, c.y.decimals)} ${c.y.unit}. Open the day.`}
                    onMouseEnter={() => setHover(p.key)} onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(p.key)} onBlur={() => setHover(null)}
                    onClick={() => c.openDay(p.date)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.openDay(p.date); } }}
                  />
                );
              })}
            </svg>
            {hp && (
              <div style={{
                position: 'absolute', pointerEvents: 'none', left: `${(sx(hp.x) / W) * 100}%`, top: `${(sy(hp.y) / H) * 100}%`,
                transform: `translate(${sx(hp.x) > W * 0.65 ? 'calc(-100% - 12px)' : '12px'}, -50%)`,
                background: PAPER, border: RULE, padding: '8px 10px', fontSize: 11.5, color: INK, whiteSpace: 'nowrap',
              }}>
                <div style={{ color: MUTED, marginBottom: 3 }}>{hp.label} · click to open</div>
                <div><span style={{ color: PLUM }}>{nf(hp.x, c.x.decimals)} {c.x.unit}</span> · <span style={{ color: PINK }}>{nf(hp.y, c.y.decimals)} {c.y.unit}</span></div>
              </div>
            )}
          </div>
        )}
        <div style={{ fontSize: 11, color: MUTED, marginTop: 10 }}>
          Each dot is one {c.grain === 'day' ? 'day' : 'week (Mon–Sun average)'}; darker dots are more recent. The dashed line is the best fit. Click a dot to open it.
        </div>
      </div>
    </section>
  );
}

/* ── the goal forecast ─────────────────────────────────────────────────── */

export function ForecastScreen({ v }: { v: TrainingVals }) {
  const f = v.goalForecast;
  const [hover, setHover] = useState<string | null>(null);
  const W = 680, H = 340, L = 44, R = 16, T = 16, B = 34;

  if (!f.ok || f.nowKg === null) {
    return (
      <section style={{ marginTop: 40 }}>
        <Heading title="Goal forecast" />
        <div style={{ ...card, marginTop: 20, padding: 24, fontSize: 13, color: SOFT }}>{f.note}</div>
      </section>
    );
  }

  const nowKg = f.nowKg;
  const startT = toT(f.history[0]?.date ?? f.today);
  const todayT = toT(f.today);
  const DAY = 86_400_000;
  const candidates = [f.eta, f.etaLate, f.plannedEta].filter((d): d is string => !!d).map(toT);
  const endT = Math.min(todayT + 365 * DAY, Math.max(todayT + 60 * DAY, ...candidates.map((t) => t + 14 * DAY)));
  const weights = [...f.history.map((p) => p.weight), f.goalKg, nowKg];
  const y0 = Math.floor(Math.min(...weights) - 1);
  const y1 = Math.ceil(Math.max(...weights) + 1);
  const sx = (t: number) => L + ((t - startT) / (endT - startT)) * (W - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const lineTo = (slopeWk: number | null) => {
    if (slopeWk === null) return null;
    const perDay = slopeWk / 7;
    const goalDays = perDay !== 0 && Math.sign(perDay) === Math.sign(f.goalKg - nowKg) ? (f.goalKg - nowKg) / perDay : Infinity;
    const days = Math.min(goalDays, (endT - todayT) / DAY);
    return { x2: sx(todayT + days * DAY), y2: sy(nowKg + perDay * days) };
  };
  const proj = lineTo(f.adjustedKgWk);
  const plan = lineTo(-Math.sign(nowKg - f.goalKg) * f.plannedKgWk);
  const measured = f.measuredKgWk ?? 0;
  const fitStartT = f.fitFrom ? toT(f.fitFrom) : todayT;
  const months: number[] = [];
  for (let d = new Date(startT); d.getTime() <= endT; d.setUTCMonth(d.getUTCMonth() + 1, 1)) {
    const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    if (t >= startT) months.push(t);
  }
  const monthStep = Math.max(1, Math.ceil(months.length / 8));
  const yt = ticks(y0, y1, 5);
  const hp = f.history.find((p) => p.date === hover) ?? null;
  const kgWk = (v: number | null) => (v === null ? '—' : `${v <= 0 ? '−' : '+'}${nf(Math.abs(v), 2)} kg/wk`);
  const changed = f.kcal !== 0 || f.steps !== 0;

  const slider = (label: string, value: number, min: number, max: number, step: number, set: (v: number) => void, unit: string) => (
    <label style={{ display: 'grid', gap: 8, flex: '1 1 240px' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: SOFT }}>
        <span>{label}</span>
        <span style={{ color: value === 0 ? MUTED : INK, fontVariantNumeric: 'tabular-nums' }}>
          {value > 0 ? '+' : value < 0 ? '−' : '±'}{nf(Math.abs(value))} {unit}
        </span>
      </span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => set(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--tr-plum)' }}
      />
    </label>
  );

  return (
    <section style={{ marginTop: 40 }}>
      <Heading title="Goal forecast" aside={f.note} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginTop: 8 }}>
        <Stat label="Trend weight today" value={`${nf(nowKg, 1)} kg`} sub={`Goal ${nf(f.goalKg, 1)} kg · ${nf(Math.abs(nowKg - f.goalKg), 1)} kg to go`} />
        <Stat label="Current pace" value={kgWk(measured)} sub={`Planned ${nf(f.plannedKgWk, 1)} kg/wk`} color={measured < 0 ? GREEN : ROSE} />
        <Stat
          label={changed ? 'Goal date with changes' : 'Goal date at this pace'}
          value={f.eta ? dateLabel(f.eta, true) : 'Not on course'}
          sub={f.eta && f.etaEarly && f.etaLate ? `Likely ${dateLabel(f.etaEarly)} – ${dateLabel(f.etaLate, true)}` : f.eta ? undefined : 'The trend is not heading toward the goal'}
          color={f.eta ? PLUM : AMBER}
        />
        <Stat label="At the planned pace" value={f.plannedEta ? dateLabel(f.plannedEta, true) : '—'} sub="0.5 kg a week" color={BLUE} />
      </div>

      <div style={{ ...card, marginTop: 16, padding: '22px 24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28 }}>
          {slider('Daily calories', f.kcal, -600, 600, 50, f.setKcal, 'kcal')}
          {slider('Daily steps', f.steps, -6000, 10000, 500, f.setSteps, 'steps')}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'baseline', marginTop: 14, fontSize: 12.5, color: SOFT }}>
          <span>
            {changed
              ? <>With these changes the pace becomes <b style={{ color: INK, fontWeight: 400 }}>{kgWk(f.adjustedKgWk)}</b>.</>
              : 'Drag a slider to see how one change moves the date.'}
          </span>
          {f.kcalForPlan !== null && f.kcalForPlan !== 0 && (
            <span style={{ color: MUTED }}>
              The planned 0.5 kg/wk needs about {nf(Math.abs(f.kcalForPlan))} kcal a day {f.kcalForPlan < 0 ? 'less' : 'more'} than now.
            </span>
          )}
          {changed && (
            <button type="button" onClick={f.reset} className="hv-tab"
              style={{ all: 'unset', cursor: 'pointer', marginLeft: 'auto', padding: '5px 11px', fontSize: 11.5, border: RULE, color: SOFT }}>
              Reset
            </button>
          )}
        </div>

        <div style={{ position: 'relative', marginTop: 18 }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
            aria-label={`Weight over time with the trend projected to ${nf(f.goalKg, 1)} kg`}>
            {yt.map((t) => (
              <g key={t}>
                <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={GRID} strokeWidth={0.5} />
                <text x={L - 8} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{nf(t, decimalsFor(yt))}</text>
              </g>
            ))}
            {months.filter((_, i) => i % monthStep === 0).map((t) => (
              <text key={t} x={sx(t)} y={H - B + 16} textAnchor="middle" fontSize={10} fill={MUTED}>
                {new Date(t).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })}
              </text>
            ))}
            <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={AXIS} strokeWidth={0.75} />
            <rect x={sx(todayT)} y={T} width={W - R - sx(todayT)} height={H - T - B} fill={BLUE_FILL} opacity={0.35} />
            <line x1={sx(todayT)} x2={sx(todayT)} y1={T} y2={H - B} stroke={AXIS} strokeWidth={0.75} />
            <text x={sx(todayT) + 5} y={T + 11} fontSize={10} fill={MUTED}>today</text>

            <line x1={L} x2={W - R} y1={sy(f.goalKg)} y2={sy(f.goalKg)} stroke={BLUE_LINE} strokeWidth={1} />
            <text x={W - R - 4} y={sy(f.goalKg) - 6} textAnchor="end" fontSize={10} fill={BLUE}>goal {nf(f.goalKg, 0)} kg</text>

            {f.history.map((p) => (
              <circle
                key={p.date} cx={sx(toT(p.date))} cy={sy(p.weight)} r={hover === p.date ? 4.5 : 2.4}
                fill={p.date >= (f.fitFrom ?? '') ? PLUM : PLUM_SOFT} style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHover(p.date)} onMouseLeave={() => setHover(null)}
                onClick={() => f.openDay(p.date)}
              >
                <title>{`${dateLabel(p.date, true)}: ${nf(p.weight, 1)} kg`}</title>
              </circle>
            ))}
            <line x1={sx(fitStartT)} y1={sy(nowKg - (measured / 7) * ((todayT - fitStartT) / DAY))} x2={sx(todayT)} y2={sy(nowKg)}
              stroke={PLUM} strokeWidth={1.75} />
            {plan && <line x1={sx(todayT)} y1={sy(nowKg)} x2={plan.x2} y2={plan.y2} stroke={BLUE} strokeWidth={1} strokeDasharray="2 4" />}
            {proj && <line x1={sx(todayT)} y1={sy(nowKg)} x2={proj.x2} y2={proj.y2} stroke={PLUM} strokeWidth={1.75} strokeDasharray="6 4" />}
            {f.eta && toT(f.eta) <= endT && (
              <g>
                {f.etaEarly && f.etaLate && (
                  <line x1={sx(toT(f.etaEarly))} x2={sx(Math.min(endT, toT(f.etaLate)))} y1={sy(f.goalKg)} y2={sy(f.goalKg)}
                    stroke={PLUM} strokeWidth={6} strokeOpacity={0.25} />
                )}
                <circle cx={sx(toT(f.eta))} cy={sy(f.goalKg)} r={4.5} fill={PLUM} />
              </g>
            )}
          </svg>
          {hp && (
            <div style={{
              position: 'absolute', pointerEvents: 'none', left: `${(sx(toT(hp.date)) / W) * 100}%`, top: `${(sy(hp.weight) / H) * 100}%`,
              transform: 'translate(10px, -120%)', background: PAPER, border: RULE, padding: '6px 9px', fontSize: 11.5, color: INK, whiteSpace: 'nowrap',
            }}>
              {dateLabel(hp.date, true)} · {nf(hp.weight, 1)} kg · click to open
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 11, color: MUTED, marginTop: 10 }}>
          <span><span style={{ color: PLUM }}>━</span> trend and projection</span>
          <span><span style={{ color: BLUE }}>┈</span> planned 0.5 kg/wk</span>
          <span><span style={{ color: PLUM, opacity: 0.4 }}>▬</span> likely arrival window</span>
          <span>Dots are weigh-ins; click one to open the day.</span>
        </div>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 8, fontStyle: 'italic' }}>
          A straight-line projection from the last month. Real loss slows as weight falls, so dates further out are more optimistic.
        </div>
      </div>
    </section>
  );
}

/* ── strength per lift ─────────────────────────────────────────────────── */

const STATUS: Record<string, { label: string; color: string }> = {
  progressing: { label: 'Progressing', color: GREEN },
  stalled: { label: 'Stalled', color: AMBER },
  resting: { label: 'Not recent', color: MUTED },
  new: { label: 'New', color: BLUE },
};

function Spark({ vals }: { vals: number[] }) {
  if (vals.length < 2) return <span style={{ display: 'inline-block', width: 72 }} />;
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 70 + 1},${21 - ((v - lo) / span) * 18}`).join(' ');
  return (
    <svg width={72} height={24} viewBox="0 0 72 24" aria-hidden="true" style={{ display: 'block' }}>
      <polyline points={pts} fill="none" stroke={PLUM} strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function StrengthScreen({ v }: { v: TrainingVals }) {
  const s = v.strength;
  const [hover, setHover] = useState<string | null>(null);
  const o = s.open;

  if (!s.trends.length) {
    return (
      <section style={{ marginTop: 40 }}>
        <Heading title="Every lift" />
        <div style={{ ...card, marginTop: 20, padding: 24, fontSize: 13, color: SOFT }}>No weighted lifts logged yet. Once Everfit syncs a few sessions, each lift gets its own trend here.</div>
      </section>
    );
  }

  const W = 600, H = 260, L = 44, R = 16, T = 22, B = 30;
  const sess = o?.sessions ?? [];
  const e1 = sess.map((x) => x.e1rm);
  const y0 = Math.floor(Math.min(...e1) * 0.95), y1 = Math.ceil(Math.max(...e1) * 1.05);
  const t0 = sess.length ? toT(sess[0].date) : 0, t1 = sess.length ? toT(sess[sess.length - 1].date) : 1;
  const sx = (t: number) => (t1 === t0 ? (L + W - R) / 2 : L + ((t - t0) / (t1 - t0)) * (W - L - R));
  const sy = (y: number) => T + (1 - (y - y0) / ((y1 - y0) || 1)) * (H - T - B);
  const yt = ticks(y0, y1, 4);
  const hp = sess.find((x) => x.date === hover) ?? null;

  return (
    <section style={{ marginTop: 40 }}>
      <Heading title="Every lift" aside={`${s.trends.length} lifts`} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, marginTop: 16, fontSize: 12.5, color: SOFT }}>
        {(['progressing', 'stalled', 'new', 'resting'] as const).map((k) => (
          <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 7, height: 7, background: STATUS[k].color }} />
            {s.counts[k]} {STATUS[k].label.toLowerCase()}
          </span>
        ))}
      </div>

      <div className="training-split" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.25fr)', gap: 24, marginTop: 20, alignItems: 'start' }}>
        <div style={{ ...card }}>
          {s.trends.map((t) => (
            <button
              key={t.key} type="button" onClick={t.select} aria-pressed={t.open} className="hv-row"
              style={{
                all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', display: 'grid',
                gridTemplateColumns: 'minmax(0,1fr) 72px 64px', gap: 12, alignItems: 'center',
                padding: '12px 16px', borderBottom: RULE_SOFT, background: t.open ? TINT : 'transparent',
                boxShadow: t.open ? 'inset 3px 0 0 var(--tr-plum)' : 'none',
              }}
            >
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13, color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.exercise}</span>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11, color: MUTED, marginTop: 3 }}>
                  {t.recentPr && <span className="tr-pr-pill" style={{ marginLeft: 0 }}>PR</span>}
                  <span style={{ color: STATUS[t.status].color }}>{STATUS[t.status].label}</span>
                  <span>· {dateLabel(t.lastDate)}</span>
                </span>
              </span>
              <Spark vals={t.sessions.map((x) => x.e1rm)} />
              <span style={{ textAlign: 'right' }}>
                <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 15, color: INK }}>{nf(t.latestE1rm, 0)}</span>
                <span style={{ fontSize: 10.5, color: t.change4w === null ? MUTED : t.change4w >= 0 ? GREEN : ROSE }}>
                  {t.change4w === null ? 'est. 1RM' : `${t.change4w >= 0 ? '+' : '−'}${nf(Math.abs(t.change4w * 100), 0)}% 4wk`}
                </span>
              </span>
            </button>
          ))}
        </div>

        {o && (
          <div style={{ ...card, padding: '22px 24px' }}>
            <div style={eyebrow}>Estimated one-rep max</div>
            <div style={{ ...display(24), marginTop: 8 }}>{o.exercise}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', marginTop: 6 }}>
              <Stat label="Best" value={`${nf(o.bestE1rm, 1)} kg`} sub={dateLabel(o.bestDate, true)} />
              <Stat label="Latest" value={`${nf(o.latestE1rm, 1)} kg`} sub={dateLabel(o.lastDate, true)} />
              <Stat label="4 weeks" value={o.change4w === null ? '—' : `${o.change4w >= 0 ? '+' : '−'}${nf(Math.abs(o.change4w * 100), 1)}%`}
                color={o.change4w === null ? MUTED : o.change4w >= 0 ? GREEN : ROSE} sub={`${o.sessions.length} sessions`} />
            </div>

            <div style={{ position: 'relative', marginTop: 8 }}>
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
                aria-label={`${o.exercise} estimated one-rep max across ${o.sessions.length} sessions`}>
                {yt.map((t) => (
                  <g key={t}>
                    <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={GRID} strokeWidth={0.5} />
                    <text x={L - 8} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{nf(t, decimalsFor(yt))}</text>
                  </g>
                ))}
                <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={AXIS} strokeWidth={0.75} />
                {sess.length > 0 && (
                  <>
                    <text x={L} y={H - 10} fontSize={10} fill={MUTED}>{dateLabel(sess[0].date, true)}</text>
                    <text x={W - R} y={H - 10} textAnchor="end" fontSize={10} fill={MUTED}>{dateLabel(sess[sess.length - 1].date, true)}</text>
                  </>
                )}
                <line x1={L} x2={W - R} y1={sy(o.bestE1rm)} y2={sy(o.bestE1rm)} stroke={BLUE_LINE} strokeWidth={0.75} strokeDasharray="3 3" />
                <polyline points={sess.map((x) => `${sx(toT(x.date))},${sy(x.e1rm)}`).join(' ')} fill="none" stroke={PLUM} strokeWidth={1.75} />
                {sess.map((x) => (
                  <g key={x.date} style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHover(x.date)} onMouseLeave={() => setHover(null)} onClick={() => s.openDay(x.date)}>
                    <circle cx={sx(toT(x.date))} cy={sy(x.e1rm)} r={12} fill="transparent" />
                    {x.pr && <circle cx={sx(toT(x.date))} cy={sy(x.e1rm)} r={8} fill="none" stroke={PINK} strokeWidth={1.25} />}
                    <circle cx={sx(toT(x.date))} cy={sy(x.e1rm)} r={hover === x.date ? 5 : 3.5}
                      fill={x.pr ? PINK : PLUM} />
                    {x.pr && <text x={sx(toT(x.date))} y={sy(x.e1rm) - 12} textAnchor="middle" fontSize={9.5} fill={PINK}>PR</text>}
                  </g>
                ))}
              </svg>
              {hp && (
                <div style={{
                  position: 'absolute', pointerEvents: 'none', left: `${(sx(toT(hp.date)) / W) * 100}%`, top: `${(sy(hp.e1rm) / H) * 100}%`,
                  transform: `translate(${sx(toT(hp.date)) > W * 0.6 ? 'calc(-100% - 10px)' : '10px'}, -120%)`,
                  background: PAPER, border: RULE, padding: '7px 10px', fontSize: 11.5, color: INK, whiteSpace: 'nowrap',
                }}>
                  <div style={{ color: MUTED }}>{dateLabel(hp.date, true)} · click to open</div>
                  <div>Top set {nf(hp.topKg, hp.topKg % 1 ? 1 : 0)} kg × {hp.topReps} · est. {nf(hp.e1rm, 1)} kg</div>
                  {hp.pr && <div style={{ color: PINK }}>🏆 PR · +{nf(hp.gain, 1)} kg on the previous best</div>}
                  <div style={{ color: MUTED }}>{nf(Math.round(hp.volume))} kg moved</div>
                </div>
              )}
            </div>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: RULE_SOFT }}>
              <div style={{ fontSize: 12.5, color: STATUS[o.status].color }}>{STATUS[o.status].label} — <span style={{ color: SOFT }}>{o.why}</span></div>
              <div style={{ fontSize: 13.5, color: BLUE, marginTop: 8 }}>Next time: {o.next}</div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ── Overview cards: the day as a pie, the body, and new PRs ───────────── */

/** Annular slice from a0 to a1 (radians, clockwise from 12 o'clock). */
const SLICE = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const p = (r: number, a: number) => `${cx + r * Math.sin(a)},${cy - r * Math.cos(a)}`;
  const big = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${r1},${r1} 0 ${big} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 ${big} 0 ${p(r0, a0)} Z`;
};

/** Where the day's calories came from, as a flat donut with a plain legend. */
export function MacroPieCard({ v }: { v: TrainingVals }) {
  const m = v.macroPie;
  const colours: Record<string, string> = { Protein: PLUM, Carbs: BLUE, Fat: PINK };
  const S = 180, C = S / 2, R1 = 86, R0 = 54;
  const total = m ? m.parts.reduce((a, p) => a + p.kcal, 0) : 0;
  const [hover, setHover] = useState<string | null>(null);
  let a = 0;

  return (
    <div style={{ ...card, padding: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <div style={eyebrow}>{v.nutritionDayLabel}</div>
        {m && <span style={{ fontSize: 11, color: MUTED }}>{Math.round((m.kcal / m.target) * 100)}% of {nf(m.target)} kcal</span>}
      </div>
      {!m ? (
        <div style={{ fontSize: 13, color: MUTED, marginTop: 20 }}>No food logged yet.</div>
      ) : (
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', marginTop: 18 }}>
          <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} role="img" style={{ flexShrink: 0, overflow: 'visible' }}
            aria-label={`${nf(m.kcal)} kcal. ${m.parts.map((p) => `${p.label} ${nf(p.g)} g`).join(', ')}`}>
            {total === 0 && <circle cx={C} cy={C} r={(R0 + R1) / 2} fill="none" stroke="var(--tr-track)" strokeWidth={R1 - R0} />}
            {total > 0 && m.parts.map((p) => {
              const span = (p.kcal / total) * Math.PI * 2;
              const a0 = a, a1 = a + span;
              a = a1;
              if (p.kcal <= 0) return null;
              const mid = (a0 + a1) / 2;
              const lift = hover === p.label ? 4 : 0;
              return (
                <path key={p.label} d={SLICE(C, C, R0, R1, a0, a1 >= Math.PI * 2 - 0.001 ? a1 - 0.001 : a1)}
                  fill={colours[p.label]} stroke={CARD} strokeWidth={2.5} strokeLinejoin="round"
                  transform={`translate(${lift * Math.sin(mid)} ${-lift * Math.cos(mid)})`}
                  style={{ transition: 'transform 150ms ease', opacity: hover && hover !== p.label ? 0.55 : 1, cursor: 'default' }}
                  onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)}>
                  <title>{`${p.label}: ${nf(p.g)} g · ${Math.round((p.kcal / total) * 100)}%`}</title>
                </path>
              );
            })}
            <text x={C} y={C + 2} textAnchor="middle" fontSize={26} fill={INK} style={{ fontFamily: 'var(--font-display)' }}>{nf(m.kcal)}</text>
            <text x={C} y={C + 20} textAnchor="middle" fontSize={11} fill={MUTED}>kcal</text>
          </svg>
          <div style={{ flex: '1 1 150px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {m.parts.map((p) => {
              const share = total ? Math.round((p.kcal / total) * 100) : 0;
              return (
                <div key={p.label} onMouseEnter={() => setHover(p.label)} onMouseLeave={() => setHover(null)}
                  style={{
                    display: 'grid', gridTemplateColumns: '10px 1fr auto auto', gap: 10, alignItems: 'baseline',
                    padding: '8px 6px', background: hover === p.label ? TINT : 'transparent', transition: 'background 150ms',
                  }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: colours[p.label], alignSelf: 'center' }} />
                  <span style={{ fontSize: 13, color: INK }}>{p.label}</span>
                  <span style={{ fontSize: 12.5, color: SOFT, fontVariantNumeric: 'tabular-nums' }}>{nf(p.g)} g</span>
                  <span style={{ fontSize: 12, color: MUTED, minWidth: 34, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{share}%</span>
                </div>
              );
            })}
            <div style={{ display: 'flex', gap: 16, fontSize: 11.5, color: MUTED, marginTop: 10, paddingLeft: 6 }}>
              <span>Fibre {m.fibre === null ? '—' : `${nf(m.fibre)} g`}</span>
              <span>Water {m.water === null ? '—' : `${nf(m.water, 1)} L`}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Weight now, its pace, how far along the journey, and the last weigh-in. */
export function BodyCard({ v }: { v: TrainingVals }) {
  const f = v.goalForecast;
  const now = f.nowKg ?? f.lastWeighIn?.weight ?? null;
  const start = f.journey.startKg;
  const done = now === null ? 0 : Math.max(0, Math.min(1, (start - now) / (start - f.goalKg)));
  const pts = f.history.slice(-40);
  const lo = pts.length ? Math.min(...pts.map((p) => p.weight)) : 0;
  const hi = pts.length ? Math.max(...pts.map((p) => p.weight)) : 1;
  const W = 260, H = 54;
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / Math.max(1, pts.length - 1)) * W},${H - 4 - ((p.weight - lo) / ((hi - lo) || 1)) * (H - 8)}`).join(' ');
  const stale = f.staleDays;
  const pace = f.measuredKgWk;

  return (
    <div style={{ ...card, padding: 28, cursor: 'pointer' }} className="hv-cell" role="button" tabIndex={0}
      onClick={v.openForecast} onKeyDown={(e) => { if (e.key === 'Enter') v.openForecast(); }}
      aria-label="Body: open the goal forecast">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={eyebrow}>Body</div>
        <span style={{ fontSize: 11, color: PLUM }}>Forecast →</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, marginTop: 14 }}>
        <span style={display(44)}>{now === null ? '—' : nf(now, 1)}</span>
        <span style={{ fontSize: 14, color: MUTED, paddingBottom: 6 }}>kg</span>
      </div>
      <div style={{ fontSize: 13, color: pace === null ? MUTED : pace < 0 ? GREEN : ROSE, marginTop: 8 }}>
        {pace === null ? 'Not enough weigh-ins for a pace' : `${pace < 0 ? '−' : '+'}${nf(Math.abs(pace), 2)} kg a week`}
        {f.eta && <span style={{ color: MUTED }}> · goal {dateLabel(f.eta, true)}</span>}
      </div>
      {pts.length > 1 && (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: H, display: 'block', marginTop: 14 }} aria-hidden="true">
          <path d={path} fill="none" stroke={PLUM} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <div style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: MUTED }}>
          <span>{nf(start, 1)} kg start</span><span>{Math.round(done * 100)}% there</span><span>{nf(f.goalKg, 0)} kg goal</span>
        </div>
        <div style={{ height: 5, background: 'var(--tr-track)', marginTop: 6 }}>
          <div style={{ height: 5, width: `${done * 100}%`, background: BLUE, transition: 'width 400ms' }} />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', marginTop: 16, borderTop: RULE_SOFT }}>
        {v.measurements.slice(0, 3).map((m) => (
          <div key={m.label} style={{ padding: '12px 8px 0 0' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED }}>{m.label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: INK, marginTop: 4 }}>{m.value}</div>
            <div style={{ fontSize: 10.5, color: m.color, marginTop: 2 }}>{m.change}</div>
          </div>
        ))}
      </div>
      {stale !== null && stale > 7 && (
        <div style={{ fontSize: 11.5, color: AMBER, marginTop: 12 }}>Last weigh-in {stale} days ago — step on the scale to refresh this.</div>
      )}
    </div>
  );
}

/* ── Head to head over the fortnight ───────────────────────────────────── */

export function VersusCharts({ v }: { v: TrainingVals }) {
  const vs = v.versus;
  const [hover, setHover] = useState<string | null>(null);
  if (!vs.ok) return null;
  const row = vs.rows.find((r) => r.id === v.versusMetric) ?? vs.rows[0];
  const fmtV = (x: number | null, r = row) => (x === null ? '—' : `${nf(x, r.decimals)}${r.unit === 'h' ? ' h' : r.unit === 'g' ? ' g' : ''}`);

  // Paired bars, one pair per day.
  const W = 680, H = 250, L = 48, R = 12, T = 14, B = 30;
  const vals = row.days.flatMap((d) => [d.you, d.them]).filter((x): x is number => x !== null);
  const lo = Math.min(0, ...vals), hi = Math.max(1, ...vals);
  const yt = ticks(lo, hi, 4);
  const y0 = Math.min(lo, yt[0]), y1 = Math.max(hi, yt[yt.length - 1]);
  const sy = (y: number) => T + (1 - (y - y0) / ((y1 - y0) || 1)) * (H - T - B);
  const slot = (W - L - R) / Math.max(1, row.days.length);
  const bw = Math.max(3, Math.min(14, slot * 0.34));
  const hd = row.days.find((d) => d.date === hover) ?? null;

  const who = (l: 'you' | 'them' | null) => (l === 'you' ? vs.youName : l === 'them' ? vs.themName : null);

  return (
    <>
      <section style={{ marginTop: 56 }}>
        <Heading title="The fortnight side by side" aside={`${row.days.length} days`} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 16 }}>
          <Chips label="Measure" items={vs.rows.map((r) => ({ label: r.label, active: r.id === row.id, go: () => v.setVersusMetric(r.id) }))} />
          <span style={{ display: 'flex', gap: 14, fontSize: 12, color: SOFT }}>
            <span><span style={{ display: 'inline-block', width: 9, height: 9, background: PLUM, marginRight: 6 }} />{vs.youName}</span>
            <span><span style={{ display: 'inline-block', width: 9, height: 9, background: PINK, marginRight: 6 }} />{vs.themName}</span>
          </span>
        </div>

        <div style={{ ...card, marginTop: 16, padding: '22px 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <Stat label={`${vs.youName} average`} value={fmtV(row.youAvg)} color={PLUM} />
            <Stat label={`${vs.themName} average`} value={fmtV(row.themAvg)} color={PINK} />
            <Stat
              label="Days won"
              value={row.better === null ? '—' : `${row.youWins} – ${row.themWins}`}
              sub={row.better === null ? 'No winner: more is not better here' : row.leader ? `${who(row.leader)} leads on average` : 'Level'}
              color={row.leader === 'you' ? PLUM : row.leader === 'them' ? PINK : INK}
            />
          </div>

          <div style={{ position: 'relative', marginTop: 10 }}>
            <svg key={row.id} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img"
              aria-label={`${row.label} each day for ${vs.youName} and ${vs.themName}`}>
              {yt.map((t) => (
                <g key={t}>
                  <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke={t === 0 ? AXIS : GRID} strokeWidth={t === 0 ? 0.75 : 0.5} />
                  <text x={L - 8} y={sy(t) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{nf(t, decimalsFor(yt))}</text>
                </g>
              ))}
              {row.youAvg !== null && <line x1={L} x2={W - R} y1={sy(row.youAvg)} y2={sy(row.youAvg)} stroke={PLUM} strokeWidth={1} strokeDasharray="4 4" />}
              {row.themAvg !== null && <line x1={L} x2={W - R} y1={sy(row.themAvg)} y2={sy(row.themAvg)} stroke={PINK} strokeWidth={1} strokeDasharray="4 4" />}
              {row.days.map((d, i) => {
                const cx = L + slot * (i + 0.5);
                const bar = (val: number | null, x: number, fill: string) => val === null ? null : (
                  <rect className="tr-up" x={x} width={bw} y={Math.min(sy(val), sy(0))} height={Math.max(1, Math.abs(sy(val) - sy(0)))} fill={fill}
                    style={{ ['--i' as string]: i, transformOrigin: `${x + bw / 2}px ${sy(0)}px` } as CSSProperties} />
                );
                return (
                  <g key={d.date} onMouseEnter={() => setHover(d.date)} onMouseLeave={() => setHover(null)} style={{ cursor: 'default' }}>
                    <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill={hover === d.date ? 'var(--tr-tint)' : 'transparent'} />
                    {bar(d.you, cx - bw - 1, PLUM)}
                    {bar(d.them, cx + 1, PINK)}
                    {d.winner && <circle cx={cx} cy={H - B + 6} r={2.5} fill={d.winner === 'you' ? PLUM : PINK} />}
                    <text x={cx} y={H - 6} textAnchor="middle" fontSize={9.5} fill={MUTED}>{d.label}</text>
                  </g>
                );
              })}
            </svg>
            {hd && (
              <div style={{
                position: 'absolute', pointerEvents: 'none', top: 8,
                left: `${((L + slot * (row.days.indexOf(hd) + 0.5)) / W) * 100}%`,
                transform: `translateX(${row.days.indexOf(hd) > row.days.length / 2 ? 'calc(-100% - 14px)' : '14px'})`,
                background: PAPER, border: RULE, padding: '7px 10px', fontSize: 11.5, color: INK, whiteSpace: 'nowrap',
              }}>
                <div style={{ color: MUTED }}>{dateLabel(hd.date)}</div>
                <div><span style={{ color: PLUM }}>{vs.youName} {fmtV(hd.you)}</span> · <span style={{ color: PINK }}>{vs.themName} {fmtV(hd.them)}</span></div>
              </div>
            )}
          </div>
          <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>
            Dashed lines are each fortnight average; the dot under a day marks who won it.{row.id === 'net' ? ' Below zero is a deficit.' : ''}
          </div>
        </div>
      </section>

      <section style={{ marginTop: 28 }}>
        <div style={{ ...card, padding: '22px 24px' }}>
          <div style={eyebrow}>Who leads what · 14-day averages</div>
          <div style={{ marginTop: 10 }}>
            {vs.rows.map((r) => {
              const total = (r.youAvg ?? 0) + (r.themAvg ?? 0);
              const youShare = r.id === 'net' || !total ? 50 : ((r.youAvg ?? 0) / total) * 100;
              return (
                <button key={r.id} type="button" onClick={() => v.setVersusMetric(r.id)} className="hv-row"
                  style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'block', width: '100%', padding: '11px 6px', borderBottom: RULE_SOFT, background: r.id === row.id ? TINT : 'transparent' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5 }}>
                    <span style={{ color: PLUM }}>{fmtV(r.youAvg, r)}</span>
                    <span style={{ color: INK }}>
                      {r.label}{r.leader && <span style={{ color: r.leader === 'you' ? PLUM : PINK }}> · {who(r.leader)}</span>}
                    </span>
                    <span style={{ color: PINK }}>{fmtV(r.themAvg, r)}</span>
                  </div>
                  {r.id !== 'net' && total > 0 && (
                    <div style={{ display: 'flex', height: 5, marginTop: 7, background: 'var(--tr-track)' }}>
                      <div style={{ width: `${youShare}%`, background: PLUM }} />
                      <div style={{ flex: 1, background: PINK }} />
                    </div>
                  )}
                  {r.better !== null && (
                    <div style={{ fontSize: 10.5, color: MUTED, marginTop: 5, textAlign: 'center' }}>days won {r.youWins} – {r.themWins}</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

/* ── Head to head: the tale of the tape ────────────────────────────────── */

function Ring({ pct, color, label }: { pct: number | null; color: string; label: string }) {
  const r = 30, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct ?? 0));
  return (
    <svg width={76} height={76} viewBox="0 0 76 76" role="img" aria-label={label} style={{ flexShrink: 0 }}>
      <circle cx={38} cy={38} r={r} fill="none" stroke="var(--tr-track)" strokeWidth={6} />
      {p > 0 && <circle className="tr-ring-fill" cx={38} cy={38} r={r} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 38 38)"
        style={{ ['--c' as string]: c, ['--o' as string]: c * (1 - p) } as CSSProperties} />}
      <text x={38} y={42} textAnchor="middle" fontSize={14} fill={INK} style={{ fontFamily: 'var(--font-display)' }}>
        {pct === null ? '—' : `${Math.round(p * 100)}%`}
      </text>
    </svg>
  );
}

function MiniSpark({ vals, color }: { vals: Array<number | null>; color: string }) {
  const pts = vals.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] !== null);
  if (pts.length < 2) return <span style={{ display: 'inline-block', width: 56, height: 16 }} />;
  const lo = Math.min(...pts.map((p) => p[1])), hi = Math.max(...pts.map((p) => p[1])), span = hi - lo || 1;
  const d = pts.map(([i, v], k) => `${k ? 'L' : 'M'}${(i / 6) * 54 + 1},${15 - ((v - lo) / span) * 13}`).join(' ');
  const [li, lv] = pts[pts.length - 1];
  return (
    <svg width={56} height={16} viewBox="0 0 56 16" aria-hidden="true" style={{ display: 'block' }}>
      <path className="tr-draw" pathLength={1} d={d} fill="none" stroke={color} strokeWidth={1.25} strokeLinejoin="round" opacity={0.85} />
      <circle cx={(li / 6) * 54 + 1} cy={15 - ((lv - lo) / span) * 13} r={1.8} fill={color} />
    </svg>
  );
}

export function TapeCard({ v }: { v: TrainingVals }) {
  const t = v.tape;
  const h = v.h2h;
  if (!t.ok || !t.you) return null;
  const Y = t.you, T = t.them;
  const fmt = (x: number | null, r: { unit: string; decimals: number }) =>
    x === null ? '—' : `${x < 0 ? '−' : ''}${nf(Math.abs(x), r.decimals)}${r.unit === 'h' ? 'h' : r.unit === 'g' ? 'g' : ''}`;

  const head = (s: NonNullable<typeof Y>, color: string, align: 'left' | 'right') => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexDirection: align === 'right' ? 'row-reverse' : 'row', textAlign: align, minWidth: 0 }}>
      <Ring pct={s.goalPct} color={color} label={`${s.name}: ${Math.round((s.goalPct ?? 0) * 100)}% of the way to goal`} />
      <div style={{ minWidth: 0 }}>
        <div style={display(24, INK)}>{s.name}</div>
        <div style={{ fontSize: 12, color: SOFT, marginTop: 6 }}>
          {s.startKg !== null && s.weightKg !== null ? `${nf(s.startKg, 1)} → ${nf(s.weightKg, 1)} kg` : s.weightKg !== null ? `${nf(s.weightKg, 1)} kg` : 'No weight published'}
        </div>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 3 }}>
          {[s.toGoKg !== null ? `${nf(s.toGoKg, 1)} kg to ${s.goalKg !== null ? nf(s.goalKg, 0) : 'goal'}` : null, s.bodyFat !== null ? `${nf(s.bodyFat, 1)}% bf` : null].filter(Boolean).join(' · ') || ' '}
        </div>
      </div>
    </div>
  );

  const rows = (list: typeof t.day, sparks: boolean) => list.map((r, ri) => {
    const max = Math.max(Math.abs(r.you ?? 0), Math.abs(r.them ?? 0)) || 1;
    const w = (x: number | null) => `${x === null ? 0 : Math.max(3, (Math.abs(x) / max) * 100)}%`;
    const tone = (side: 'you' | 'them') => (r.winner === side ? (side === 'you' ? PLUM : PINK) : r.winner ? MUTED : INK);
    const target = (x: number | null, tgt?: number | null) => (x !== null && tgt ? `${Math.round((x / tgt) * 100)}% of ${nf(tgt)}g` : null);
    return (
      <div key={r.key} className="tape-row tr-rise" style={{ ['--i' as string]: ri } as CSSProperties}>
        <div className="tape-val" style={{ textAlign: 'left' }}>
          <b style={{ color: tone('you') }}>{fmt(r.you, r)}</b>
          {sparks && <MiniSpark vals={r.youSpark} color={PLUM} />}
          {target(r.you, r.youTarget) && <span>{target(r.you, r.youTarget)}</span>}
        </div>
        <div className="tape-bar tape-bar-l"><i className="tr-grow-l" style={{ width: w(r.you), background: r.winner === 'them' ? 'var(--tr-plum-soft)' : PLUM }} /></div>
        <div className="tape-label">
          {r.label}
          {r.winner && <span style={{ color: r.winner === 'you' ? PLUM : PINK }} aria-label={r.winner === 'you' ? 'you lead' : 'they lead'}>{r.winner === 'you' ? '←' : '→'}</span>}
        </div>
        <div className="tape-bar tape-bar-r"><i className="tr-grow-r" style={{ width: w(r.them), background: r.winner === 'you' ? 'var(--tr-pink-line)' : PINK }} /></div>
        <div className="tape-val" style={{ textAlign: 'right', alignItems: 'flex-end' }}>
          <b style={{ color: tone('them') }}>{fmt(r.them, r)}</b>
          {sparks && <MiniSpark vals={r.themSpark} color={PINK} />}
          {target(r.them, r.themTarget) && <span>{target(r.them, r.themTarget)}</span>}
        </div>
      </div>
    );
  });

  const dayWins = t.day.filter((r) => r.winner === 'you').length;
  const dayLosses = t.day.filter((r) => r.winner === 'them').length;

  return (
    <section className="tape" aria-label="You and them, side by side">
      <div className="tape-head">
        {head(Y, PLUM, 'left')}
        <div className="tape-vs">vs</div>
        {T ? head(T, PINK, 'right') : <div style={{ fontSize: 13, color: MUTED, textAlign: 'right' }}>{h.peerMessage ?? 'Their side is not answering.'}</div>}
      </div>

      <div className="tape-sub">
        <div className="tape-step">
          <button type="button" onClick={h.prevDay} disabled={!h.canGoBackDay} aria-label="Earlier day">‹</button>
          <span>{h.dayLabel}</span>
          <button type="button" onClick={h.nextDay} disabled={!h.canGoForwardDay} aria-label="Later day">›</button>
        </div>
        {T && (dayWins + dayLosses > 0) && (
          <span style={{ fontSize: 12, color: SOFT }}>
            Day won <b style={{ color: PLUM, fontWeight: 500 }}>{dayWins}</b> – <b style={{ color: PINK, fontWeight: 500 }}>{dayLosses}</b>
          </span>
        )}
      </div>

      <div className="tape-rows" key={`day-${h.dayLabel}`}>{rows(t.day, true)}</div>

      <div style={{ ...eyebrow, margin: '22px 0 4px', textAlign: 'center' }}>This week</div>
      <div className="tape-rows">{rows(t.week, false)}</div>

      {(h.you?.food?.length || h.them?.food?.length) ? (
        <details className="tape-food">
          <summary>What each of you ate · {h.dayLabel.toLowerCase()}</summary>
          <div className="tape-food-cols">
            {[h.you, h.them].map((p, i) => p && (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: i ? PINK : PLUM, marginBottom: 6 }}>
                  <span>{p.name}</span><span>{p.foodTotal}</span>
                </div>
                {p.food === null ? <div style={{ fontSize: 12, color: MUTED }}>Does not publish food.</div>
                  : !p.food.length ? <div style={{ fontSize: 12, color: MUTED, fontStyle: 'italic' }}>Nothing logged.</div>
                    : p.food.map((f) => (
                      <div key={f.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '6px 0', borderBottom: RULE_SOFT, fontSize: 12.5 }}>
                        <span style={{ color: INK, minWidth: 0 }}>{f.name}{f.macros && <span style={{ color: MUTED, fontSize: 11 }}> · {f.macros}</span>}</span>
                        <span style={{ color: SOFT, whiteSpace: 'nowrap' }}>{f.kcal}</span>
                      </div>
                    ))}
              </div>
            ))}
          </div>
        </details>
      ) : null}

      <div className="tape-foot">
        <span>{Y.name} published {Y.updatedAt ?? '—'}</span>
        <span style={{ color: MUTED }}>Lines beside each figure are the seven days up to the chosen day · ← → marks who leads</span>
        {T && <span>{T.name} published {T.updatedAt ?? '—'}</span>}
      </div>
    </section>
  );
}

/** Counts from the previous value to the new one, for a score that should feel alive. */
export function CountUp({ value, ms = 700 }: { value: number; ms?: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - k) ** 3;
      setShown(Math.round(a + (value - a) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{shown}</>;
}

/* ── Nutrition tab: Macros and Meals ───────────────────────────────────── */

const MACRO_COLOURS = { protein: PLUM, carbs: BLUE, fat: PINK } as const;

function WindowChips({ v }: { v: TrainingVals }) {
  return <Chips label="Window" items={v.nutritionLab.windows} />;
}

export function MacrosScreen({ v }: { v: TrainingVals }) {
  const n = v.nutritionLab;
  const t = n.targets;
  const [hover, setHover] = useState<string | null>(null);
  const days = n.days;
  const fmt0 = (x: number | null, unit = '') => (x === null ? '—' : `${nf(x)}${unit}`);

  // Stacked daily calories by macro, against the target, with a 7-day average line.
  const W = 760, H = 260, L = 46, R = 12, T = 14, B = 28;
  const kcalOf = (d: typeof days[number]) => ({ p: (d.proteinG ?? 0) * 4, c: (d.carbsG ?? 0) * 4, f: (d.fatG ?? 0) * 9 });
  const maxK = Math.max(t.kcal * 1.15, ...days.map((d) => d.kcal ?? 0), ...days.map((d) => { const k = kcalOf(d); return k.p + k.c + k.f; }));
  const yt = ticks(0, maxK, 4);
  const y1 = yt[yt.length - 1] || maxK;
  const sy = (y: number) => T + (1 - y / y1) * (H - T - B);
  const slot = (W - L - R) / Math.max(1, days.length);
  const bw = Math.max(2, Math.min(18, slot * 0.66));
  const roll = days.map((_, i) => {
    const w = days.slice(Math.max(0, i - 6), i + 1).filter((d) => d.kcal !== null).map((d) => d.kcal as number);
    return w.length >= 3 ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });
  // The average breaks where logging stops, rather than drawing across days with nothing in them.
  const rollPath = roll.reduce<string>((acc, r, i) => {
    if (r === null || !days[i].logged) return acc;
    const pt = `${L + slot * (i + 0.5)},${sy(r)}`;
    const joined = i > 0 && roll[i - 1] !== null && days[i - 1].logged;
    return acc + (joined ? ` L${pt}` : ` M${pt}`);
  }, '');
  const hd = days.find((d) => d.date === hover) ?? null;
  const labelEvery = Math.ceil(days.length / 10);

  // Protein per day against the target.
  const PH = 320;
  const maxP = Math.max(t.proteinG * 1.25, ...days.map((d) => d.proteinG ?? 0));
  const py = (y: number) => 14 + (1 - y / maxP) * (PH - 14 - 22);

  return (
    <section style={{ marginTop: 40 }}>
      <Heading title="Macros over time" aside={`${n.logged} of ${n.windowDays} days logged`} />
      <div style={{ marginTop: 16 }}><WindowChips v={v} /></div>

      <div style={{ ...card, marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', padding: '6px 22px' }}>
        <Stat label="Average calories" value={fmt0(n.avg.kcal === null ? null : Math.round(n.avg.kcal))} sub={`target ${nf(t.kcal)} · ${n.kcalOnTargetDays} days within 10%`} />
        <Stat label="Average protein" value={n.avg.proteinG === null ? '—' : `${nf(n.avg.proteinG)} g`}
          sub={`${n.avg.proteinPerKg === null ? '' : `${nf(n.avg.proteinPerKg, 2)} g/kg · `}hit ${n.proteinHitDays} of ${n.logged} days`}
          color={(n.avg.proteinG ?? 0) >= t.proteinG * 0.95 ? GREEN : INK} />
        <Stat label="Protein streak" value={`${n.proteinStreak} ${n.proteinStreak === 1 ? 'day' : 'days'}`} sub={`target ${nf(t.proteinG)} g`} color={n.proteinStreak >= 3 ? GREEN : INK} />
        <Stat label="Average net" value={n.avg.net === null ? '—' : `${n.avg.net < 0 ? '−' : '+'}${nf(Math.abs(n.avg.net))}`}
          sub={n.impliedKgPerWeek === null ? 'needs calories out too' : `≈ ${n.impliedKgPerWeek < 0 ? '−' : '+'}${nf(Math.abs(n.impliedKgPerWeek), 2)} kg a week`}
          color={n.avg.net === null ? INK : n.avg.net < 0 ? GREEN : ROSE} />
        <Stat label="Fibre" value={n.avg.fibreG === null ? '—' : `${nf(n.avg.fibreG)} g`} sub={`target ${t.fibreG} g`} color={(n.avg.fibreG ?? 0) >= t.fibreG ? GREEN : AMBER} />
        <Stat label="Sugar" value={n.avg.sugarG === null ? '—' : `${nf(n.avg.sugarG)} g`} sub="average a day" />
      </div>

      {n.split && (
        <div style={{ ...card, marginTop: 16, padding: '18px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={eyebrow}>Where the calories come from</div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: SOFT }}>
              {(['protein', 'carbs', 'fat'] as const).map((k) => (
                <span key={k}><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, background: MACRO_COLOURS[k], marginRight: 6 }} />
                  {k[0].toUpperCase() + k.slice(1)} {Math.round(n.split![k] * 100)}% · {nf(k === 'protein' ? n.avg.proteinG ?? 0 : k === 'carbs' ? n.avg.carbsG ?? 0 : n.avg.fatG ?? 0)} g
                </span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', height: 12, marginTop: 12, borderRadius: 999, overflow: 'hidden', background: 'var(--tr-track)' }}>
            {(['protein', 'carbs', 'fat'] as const).map((k) => <div key={k} style={{ width: `${n.split![k] * 100}%`, background: MACRO_COLOURS[k] }} />)}
          </div>
        </div>
      )}

      <div style={{ ...card, marginTop: 16, padding: '20px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={eyebrow}>Calories each day, by macro</div>
          <span style={{ fontSize: 11, color: MUTED }}><span style={{ color: BLUE }}>━</span> target · <span style={{ color: INK }}>━</span> 7-day average · click a day to open it</span>
        </div>
        <div style={{ position: 'relative', marginTop: 10 }}>
          <svg key={`k${n.windowDays}`} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Daily calories split into protein, carbohydrate and fat">
            {yt.map((y) => (
              <g key={y}>
                <line x1={L} x2={W - R} y1={sy(y)} y2={sy(y)} stroke={GRID} strokeWidth={0.5} />
                <text x={L - 8} y={sy(y) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{nf(y)}</text>
              </g>
            ))}
            <line x1={L} x2={W - R} y1={sy(t.kcal)} y2={sy(t.kcal)} stroke={BLUE} strokeWidth={1} strokeDasharray="4 4" />
            {days.map((d, i) => {
              const k = kcalOf(d);
              const cx = L + slot * (i + 0.5);
              let base = sy(0);
              const seg = (val: number, colour: string, key: string) => {
                if (val <= 0) return null;
                const h = sy(0) - sy(val);
                base -= h;
                return <rect key={key} className="tr-up" x={cx - bw / 2} y={base} width={bw} height={h} fill={colour}
                  style={{ ['--i' as string]: i, transformOrigin: `${cx}px ${sy(0)}px` } as CSSProperties} />;
              };
              return (
                <g key={d.date} style={{ cursor: d.logged ? 'pointer' : 'default' }} onMouseEnter={() => setHover(d.date)} onMouseLeave={() => setHover(null)}
                  onClick={() => d.logged && v.openDay(d.date)}>
                  <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill={hover === d.date ? 'var(--tr-tint)' : 'transparent'} />
                  {seg(k.p, MACRO_COLOURS.protein, 'p')}{seg(k.c, MACRO_COLOURS.carbs, 'c')}{seg(k.f, MACRO_COLOURS.fat, 'f')}
                  {!d.logged && <circle cx={cx} cy={sy(0) - 3} r={1.6} fill={MUTED} />}
                  {i % labelEvery === 0 && (
                    <text x={cx} y={H - 8} textAnchor="middle" fontSize={9.5} fill={MUTED}>
                      {new Date(`${d.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                    </text>
                  )}
                </g>
              );
            })}
            {rollPath && <path d={rollPath} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.75} />}
          </svg>
          {hd && (
            <div style={{
              position: 'absolute', pointerEvents: 'none', top: 6,
              left: `${((L + slot * (days.indexOf(hd) + 0.5)) / W) * 100}%`,
              transform: `translateX(${days.indexOf(hd) > days.length / 2 ? 'calc(-100% - 12px)' : '12px'})`,
              background: PAPER, border: RULE, borderRadius: 10, padding: '8px 11px', fontSize: 11.5, color: INK, whiteSpace: 'nowrap',
            }}>
              <div style={{ color: MUTED }}>{dateLabel(hd.date, true)}</div>
              {hd.logged ? (
                <>
                  <div>{nf(hd.kcal ?? 0)} kcal{hd.net !== null && <span style={{ color: hd.net < 0 ? GREEN : ROSE }}> · net {hd.net < 0 ? '−' : '+'}{nf(Math.abs(hd.net))}</span>}</div>
                  <div style={{ color: SOFT }}>P {nf(hd.proteinG ?? 0)} g · C {nf(hd.carbsG ?? 0)} g · F {nf(hd.fatG ?? 0)} g</div>
                </>
              ) : <div style={{ color: MUTED }}>Nothing logged</div>}
            </div>
          )}
        </div>
      </div>

      <div className="training-pair" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)', gap: 16, marginTop: 16, alignItems: 'start' }}>
        <div style={{ ...card, padding: '20px 22px' }}>
          <div style={eyebrow}>Protein each day</div>
          <svg viewBox={`0 0 ${W} ${PH}`} style={{ width: '100%', height: 'auto', display: 'block', marginTop: 10 }} role="img" aria-label="Daily protein against target">
            <line x1={L} x2={W - R} y1={py(t.proteinG)} y2={py(t.proteinG)} stroke={BLUE} strokeWidth={1} strokeDasharray="4 4" />
            <text x={W - R} y={py(t.proteinG) - 5} textAnchor="end" fontSize={10} fill={BLUE}>{nf(t.proteinG)} g</text>
            {days.map((d, i) => {
              const cx = L + slot * (i + 0.5);
              if (d.proteinG === null) return null;
              return <rect key={d.date} className="tr-up" x={cx - bw / 2} y={py(d.proteinG)} width={bw} height={py(0) - py(d.proteinG)}
                fill={d.proteinHit ? GREEN : PLUM_SOFT} rx={2} onClick={() => v.openDay(d.date)} style={{ cursor: 'pointer', ['--i' as string]: i, transformOrigin: `${cx}px ${py(0)}px` } as CSSProperties} />;
            })}
          </svg>
          <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>Green days reached at least 95% of the target.</div>
        </div>
        <div style={{ ...card, padding: '20px 22px' }}>
          <div style={eyebrow}>Records in this window</div>
          {[['Most protein', n.bestProtein, (d: NonNullable<typeof n.bestProtein>) => `${nf(d.proteinG ?? 0)} g`], ['Most calories', n.highestKcal, (d: NonNullable<typeof n.highestKcal>) => `${nf(d.kcal ?? 0)} kcal`]].map(([label, d, f]) => {
            const day = d as typeof n.bestProtein;
            return (
              <button key={label as string} type="button" disabled={!day} onClick={() => day && v.openDay(day.date)} className="hv-row"
                style={{ all: 'unset', boxSizing: 'border-box', display: 'flex', justifyContent: 'space-between', width: '100%', padding: '12px 6px', borderBottom: RULE_SOFT, cursor: day ? 'pointer' : 'default' }}>
                <span style={{ fontSize: 13, color: SOFT }}>{label as string}</span>
                <span style={{ fontSize: 13, color: INK }}>{day ? `${(f as (x: NonNullable<typeof n.bestProtein>) => string)(day)} · ${dateLabel(day.date)}` : '—'}</span>
              </button>
            );
          })}
          <div style={{ fontSize: 12, color: SOFT, marginTop: 14, lineHeight: 1.6 }}>
            Water: {n.avg.waterL === null ? 'not syncing from Apple Health' : `${nf(n.avg.waterL, 1)} L a day against ${nf(t.waterL, 1)} L`}.
          </div>
        </div>
      </div>

      <div style={{ ...card, marginTop: 16, padding: '20px 22px', overflowX: 'auto' }}>
        <div style={eyebrow}>Week by week</div>
        <table style={{ width: '100%', marginTop: 10, borderCollapse: 'collapse', fontSize: 12.5, minWidth: 560 }}>
          <thead>
            <tr style={{ color: MUTED, textAlign: 'right' }}>
              {['Week of', 'Logged', 'Calories', 'Protein', 'Carbs', 'Fat', 'Fibre', 'Net', 'Protein days'].map((h, i) => (
                <th key={h} style={{ fontWeight: 400, fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '8px 6px', textAlign: i === 0 ? 'left' : 'right', borderBottom: RULE }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {n.weeks.map((w) => (
              <tr key={w.start} style={{ textAlign: 'right', color: INK }}>
                <td style={{ textAlign: 'left', padding: '9px 6px', borderBottom: RULE_SOFT }}>{w.label}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT, color: SOFT }}>{w.logged}/7</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT }}>{w.kcal === null ? '—' : nf(w.kcal)}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT, color: (w.proteinG ?? 0) >= t.proteinG * 0.95 ? GREEN : INK }}>{w.proteinG === null ? '—' : `${nf(w.proteinG)} g`}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT }}>{w.carbsG === null ? '—' : `${nf(w.carbsG)} g`}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT }}>{w.fatG === null ? '—' : `${nf(w.fatG)} g`}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT, color: (w.fibreG ?? 0) >= t.fibreG ? GREEN : SOFT }}>{w.fibreG === null ? '—' : `${nf(w.fibreG)} g`}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT, color: w.net === null ? MUTED : w.net < 0 ? GREEN : ROSE }}>{w.net === null ? '—' : `${w.net < 0 ? '−' : '+'}${nf(Math.abs(w.net))}`}</td>
                <td style={{ padding: '9px 6px', borderBottom: RULE_SOFT, color: SOFT }}>{w.proteinHits}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ fontSize: 11, color: MUTED, marginTop: 8 }}>Averages are over logged days only, so a day MyFitnessPal never saw does not pull them down.</div>
      </div>
    </section>
  );
}

export function MealsScreen({ v }: { v: TrainingVals }) {
  const m = v.nutritionLab.meals;
  if (!m.daysWithMeals) {
    return (
      <section style={{ marginTop: 40 }}>
        <Heading title="When you eat" />
        <div style={{ marginTop: 16 }}><WindowChips v={v} /></div>
        <div style={{ ...card, marginTop: 16, padding: 24, fontSize: 13, color: SOFT, lineHeight: 1.7 }}>
          No meals in this window yet. They arrive from MyFitnessPal through the Health Auto Export automation that has Summarize Data turned off,
          so they start from the day that was set up. Days that only arrived as totals still count on the Macros page.
        </div>
      </section>
    );
  }
  const W = 760, H = 170, L = 40, R = 10, T = 12, B = 24;
  const maxH = Math.max(1, ...m.byHour);
  const slot = (W - L - R) / 24;
  const sy = (y: number) => T + (1 - y / maxH) * (H - T - B);
  // The day timeline runs 5am to midnight.
  const T0 = 5 * 60, T1 = 24 * 60;
  const tx = (mins: number) => `${((Math.min(T1, Math.max(T0, mins)) - T0) / (T1 - T0)) * 100}%`;

  return (
    <section style={{ marginTop: 40 }}>
      <Heading title="When you eat" aside={`${m.daysWithMeals} days with meals`} />
      <div style={{ marginTop: 16 }}><WindowChips v={v} /></div>

      <div style={{ ...card, marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', padding: '6px 22px' }}>
        <Stat label="First meal" value={m.firstMeal ?? '—'} sub="average time" />
        <Stat label="Last meal" value={m.lastMeal ?? '—'} sub="average time" />
        <Stat label="Eating window" value={m.windowHours === null ? '—' : `${nf(m.windowHours, 1)} h`} sub="first to last" />
        <Stat label="Meals a day" value={m.mealsPerDay === null ? '—' : nf(m.mealsPerDay, 1)} sub="as logged" />
      </div>

      <div className="training-pair" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 16, marginTop: 16, alignItems: 'start' }}>
        <div style={{ ...card, padding: '20px 22px' }}>
          <div style={eyebrow}>Calories by hour of the day</div>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', marginTop: 10 }} role="img" aria-label="Calories eaten in each hour of the day across the window">
            <line x1={L} x2={W - R} y1={sy(0)} y2={sy(0)} stroke={AXIS} strokeWidth={0.75} />
            {m.byHour.map((k, h) => (
              <g key={h}>
                {k > 0 && <rect className="tr-up" x={L + slot * h + slot * 0.15} y={sy(k)} width={slot * 0.7} height={sy(0) - sy(k)} rx={2} fill={PLUM}
                  style={{ ['--i' as string]: h, transformOrigin: `${L + slot * (h + 0.5)}px ${sy(0)}px` } as CSSProperties}><title>{`${String(h).padStart(2, '0')}:00 · ${nf(Math.round(k))} kcal`}</title></rect>}
                {h % 3 === 0 && <text x={L + slot * (h + 0.5)} y={H - 6} textAnchor="middle" fontSize={9.5} fill={MUTED}>{String(h).padStart(2, '0')}</text>}
              </g>
            ))}
          </svg>
          <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>Times are when each meal was logged in MyFitnessPal.</div>
        </div>
        <div style={{ ...card, padding: '20px 22px' }}>
          <div style={eyebrow}>Where the day’s calories land</div>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {m.buckets.map((b) => (
              <div key={b.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ color: INK }}>{b.label}</span><span style={{ color: SOFT }}>{Math.round(b.share * 100)}%</span>
                </div>
                <div style={{ height: 6, marginTop: 6, borderRadius: 999, background: 'var(--tr-track)', overflow: 'hidden' }}>
                  <div style={{ width: `${b.share * 100}%`, height: '100%', background: PINK }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ ...card, marginTop: 16, padding: '20px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={eyebrow}>Recent days, meal by meal</div>
          <span style={{ fontSize: 11, color: MUTED }}>Dot size is calories · 5am to midnight · click a day to open it</span>
        </div>
        <div style={{ marginTop: 12 }}>
          {m.recent.map((d) => (
            <button key={d.date} type="button" onClick={() => v.openDay(d.date)} className="hv-row"
              style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'grid', gridTemplateColumns: '84px 1fr 70px', gap: 12, alignItems: 'center', width: '100%', padding: '10px 6px', borderBottom: RULE_SOFT }}>
              <span style={{ fontSize: 12, color: SOFT }}>{dateLabel(d.date)}</span>
              <span style={{ position: 'relative', height: 22, borderRadius: 999, background: 'var(--tr-track)' }}>
                {d.meals.map((ml, i) => {
                  const size = Math.max(8, Math.min(22, 6 + ml.kcal / 40));
                  return (
                    <span key={i} title={`${ml.time} · ${ml.name} · ${nf(ml.kcal)} kcal`}
                      style={{ position: 'absolute', top: '50%', left: tx(ml.minutes), width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: '50%', background: PLUM, opacity: 0.85, border: `1.5px solid ${CARD}` }} />
                  );
                })}
              </span>
              <span style={{ fontSize: 12, color: INK, textAlign: 'right' }}>{nf(d.meals.reduce((a, x) => a + x.kcal, 0))} kcal</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
