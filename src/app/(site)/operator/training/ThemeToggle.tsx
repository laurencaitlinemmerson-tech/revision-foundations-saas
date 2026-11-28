'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { INK, MUTED, ON_ACCENT, RULE, SOFT } from './palette';

/**
 * Light, dark, or whatever the system says.
 *
 * The choice is a per-device preference, so it lives in this browser's storage
 * rather than the operator state. It is resolved to an explicit `data-theme` on
 * the nearest `.training-shell`, which is all `training.css` reads, and a system
 * choice follows the OS live when it flips at sunset.
 */

type Choice = 'system' | 'light' | 'dark';
const KEY = 'operator-training-theme';
const OPTIONS: Array<[Choice, string]> = [['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];

// Applied before paint so a dark-mode reader never sees a cream flash.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function readChoice(): Choice {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

export default function ThemeToggle() {
  const ref = useRef<HTMLDivElement>(null);
  const [choice, setChoice] = useState<Choice>('system');

  useIsoLayoutEffect(() => { setChoice(readChoice()); }, []);

  useIsoLayoutEffect(() => {
    const shell = ref.current?.closest<HTMLElement>('.training-shell');
    if (!shell) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const apply = () => {
      const theme = choice === 'system' ? (mq.matches ? 'dark' : 'light') : choice;
      shell.dataset.theme = theme;
      // The page scrollbar belongs to <html>, so it takes the theme from there.
      root.style.colorScheme = theme;
    };
    apply();
    if (choice === 'system') mq.addEventListener('change', apply);
    return () => {
      mq.removeEventListener('change', apply);
      root.style.colorScheme = '';
    };
  }, [choice]);

  const pick = (c: Choice) => {
    setChoice(c);
    try {
      if (c === 'system') window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, c);
    } catch {
      // Private mode or blocked storage: the choice still holds for this visit.
    }
  };

  return (
    <div ref={ref} role="radiogroup" aria-label="Theme" style={{ display: 'flex', border: RULE }}>
      {OPTIONS.map(([c, label], i) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={choice === c}
          onClick={() => pick(c)}
          style={{
            flex: 1, padding: '7px 0', fontSize: 10.5, letterSpacing: '0.12em', textTransform: 'uppercase',
            cursor: 'pointer', border: 'none', borderLeft: i ? RULE : 'none',
            background: choice === c ? INK : 'transparent', color: choice === c ? ON_ACCENT : SOFT,
          }}
        >
          {label}
        </button>
      ))}
      <span className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', color: MUTED }}>
        {choice === 'system' ? 'Following your system setting' : `${choice} theme`}
      </span>
    </div>
  );
}
