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
            <div key={l.key} style={{ padding: '11px 0', borderBottom: RULE_SOFT }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ fontSize: 13, color: INK }}>{l.name}</span>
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
                    <circle cx={sx(toT(x.date))} cy={sy(x.e1rm)} r={hover === x.date ? 5 : 3.5}
                      fill={x.e1rm === o.bestE1rm ? PINK : PLUM} />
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
