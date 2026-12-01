'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { AVATAR, INK, LILAC_HAZE, MUTED, PAPER, PLUM, RULE, RULE_SOFT, SIDEBAR, SOFT } from './palette';
import ThemeToggle from './ThemeToggle';

/**
 * The operator area's frame: sidebar, theme switch and the page beside them.
 *
 * Training and Nursing both sit inside it, so moving between them keeps the
 * same sidebar, the same theme and the same place to find everything. An item
 * either acts in place (a Training screen) or links to another page.
 */

export type SideItem = {
  key: string;
  label: string;
  mark: string;
  active?: boolean;
  onClick?: () => void;
  href?: string;
  /** Draw a hairline above this item, to set a group apart. */
  gapBefore?: boolean;
};

/** The Training groups as links, for pages outside the Training screen. */
export const TRAINING_LINKS: SideItem[] = [
  { key: 'Today', label: 'Today', mark: 'I', href: '/operator' },
  { key: 'Training', label: 'Training', mark: 'II', href: '/operator?s=Workouts' },
  { key: 'Body', label: 'Body', mark: 'III', href: '/operator?s=Progress' },
  { key: 'Nutrition', label: 'Nutrition', mark: 'IV', href: '/operator?s=Nutrition' },
  { key: 'Looking back', label: 'Looking back', mark: 'V', href: '/operator?s=Review' },
  { key: 'Head to head', label: 'Head to head', mark: 'VI', href: '/operator?s=Head%20to%20head' },
  { key: 'Settings', label: 'Settings', mark: '⚙', href: '/operator?s=Settings' },
];

/** The other operator pages. */
export const PAGE_LINKS = (current: 'training' | 'nursing'): SideItem[] => [
  { key: 'Nursing', label: 'Nursing', mark: '✚', href: '/operator/nursing', active: current === 'nursing', gapBefore: true },
  { key: 'Study', label: 'Study & today', mark: '→', href: '/operator/study' },
];

/** Remembers whether the sidebar is hidden, on this device only. */
const SIDEBAR_KEY = 'operator-training-sidebar';

function useSidebarHidden(): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    // localStorage is only readable after mount.
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHidden(window.localStorage.getItem(SIDEBAR_KEY) === 'hidden');
    } catch {
      // Blocked storage: the sidebar just starts open.
    }
  }, []);
  const set = (next: boolean) => {
    setHidden(next);
    try {
      if (next) window.localStorage.setItem(SIDEBAR_KEY, 'hidden');
      else window.localStorage.removeItem(SIDEBAR_KEY);
    } catch {
      // Private mode: the choice still holds for this visit.
    }
  };
  return [hidden, set];
}

/** Two stacked bars and a side panel: reads as "sidebar". */
function SidebarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" />
      <path d="M6 2.5v11" stroke="currentColor" />
    </svg>
  );
}

export default function OperatorFrame({
  title, items, name, note, initial, children,
}: {
  title: string;
  items: SideItem[];
  name: string;
  note: string;
  initial: string;
  children: ReactNode;
}) {
  const [sidebarHidden, setSidebarHidden] = useSidebarHidden();
  const row = (active: boolean): CSSProperties => ({
    all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', alignItems: 'baseline', gap: 12,
    padding: '15px 28px', borderBottom: RULE_SOFT, fontSize: 14,
    fontWeight: active ? 400 : 300,
    color: active ? PLUM : SOFT,
    background: active ? LILAC_HAZE : 'transparent',
    transition: 'background 200ms cubic-bezier(0.4,0,0.2,1)',
  });

  return (
    <div
      className="training-grid"
      data-sidebar={sidebarHidden ? 'hidden' : 'shown'}
      style={{ display: 'grid', gridTemplateColumns: '252px 1fr', minHeight: '100vh', background: PAPER }}
    >
      {sidebarHidden && (
        <button
          type="button"
          className="tr-sidebar-show hv-tab"
          onClick={() => setSidebarHidden(false)}
          aria-label="Show sidebar"
          title="Show sidebar"
        >
          <SidebarIcon />
          <span>Menu</span>
        </button>
      )}
      <aside
        id="training-sidebar"
        hidden={sidebarHidden}
        className="training-aside"
        style={{
          borderRight: RULE, background: SIDEBAR, padding: '40px 0 28px',
          position: 'sticky', top: 0, height: '100vh', display: 'flex', flexDirection: 'column',
        }}
      >
        <div className="training-brand" style={{ padding: '0 28px 32px', position: 'relative' }}>
          <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: MUTED }}>The Nurse Lab</div>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 400, letterSpacing: '-0.015em',
            lineHeight: 1, color: INK, marginTop: 6,
          }}>
            {title}
          </div>
          <button
            type="button"
            className="tr-sidebar-hide hv-tab"
            onClick={() => setSidebarHidden(true)}
            aria-label="Hide sidebar"
            aria-controls="training-sidebar"
            title="Hide sidebar"
          >
            <SidebarIcon />
          </button>
        </div>
        <nav className="training-nav" style={{ display: 'flex', flexDirection: 'column', borderTop: RULE }}>
          {items.map((item) => {
            const inner = (
              <>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 11, color: MUTED, minWidth: 18 }}>{item.mark}</span>
                <span>{item.label}</span>
              </>
            );
            const style = { ...row(!!item.active), ...(item.gapBefore ? { borderTop: RULE, marginTop: 10 } : {}) };
            return item.href ? (
              <Link
                key={item.key} href={item.href} aria-current={item.active ? 'page' : undefined}
                className="hv-nav tr-nav-link" style={style}
              >
                {inner}
              </Link>
            ) : (
              <button
                key={item.key} type="button" onClick={item.onClick} aria-current={item.active ? 'page' : undefined}
                className="hv-nav" style={style}
              >
                {inner}
              </button>
            );
          })}
        </nav>
        <div className="training-aside-theme" style={{ marginTop: 'auto', padding: '20px 32px 0' }}>
          <ThemeToggle />
        </div>
        <div className="training-aside-user" style={{ marginTop: 20, padding: 32, borderTop: RULE }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%', background: AVATAR,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontSize: 15, color: INK,
            }}>
              {initial}
            </div>
            <div>
              <div style={{ fontSize: 13, color: INK }}>{name}</div>
              <div style={{ fontSize: 11, color: MUTED }}>{note}</div>
            </div>
          </div>
        </div>
      </aside>
      {children}
    </div>
  );
}
