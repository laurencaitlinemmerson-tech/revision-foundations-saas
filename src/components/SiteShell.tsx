'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SignedIn, SignedOut, UserButton } from '@clerk/nextjs';
import {
  BookA, BookOpen, Brain, ClipboardList, CreditCard, HelpCircle, Home, Info, LayoutDashboard,
  Lightbulb, Mail, Menu, MessageSquare, Moon, Newspaper, Search, Stethoscope, Sun, X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import {
  A11Y_CHANGE_EVENT, A11Y_STORAGE_KEY, applyA11ySettingsToRoot, readA11ySettingsFromStorage,
} from '@/lib/accessibility';
import './site-shell.css';

/**
 * The site's frame: a sidebar on every page instead of a top bar.
 *
 * On a phone the sidebar becomes a drawer behind a slim fixed top bar, which
 * sits where the old navbar did so pages keep their spacing. The light/dark
 * switch drives the same night mode as the accessibility panel, so the two
 * never disagree.
 */

type Item = { href: string; label: string; icon: LucideIcon; signedIn?: boolean };

const GROUPS: Array<{ title: string; items: Item[] }> = [
  {
    title: 'Study',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, signedIn: true },
      { href: '/hub', label: 'Hub', icon: BookOpen },
      { href: '/osce', label: 'OSCE', icon: Stethoscope },
      { href: '/quiz', label: 'Quiz', icon: HelpCircle },
      { href: '/hub/mocks', label: 'Mock exams', icon: ClipboardList },
      { href: '/hub/questions', label: 'Q&A board', icon: MessageSquare },
      { href: '/hub/glossary', label: 'Glossary', icon: BookA },
    ],
  },
  {
    title: 'Learn',
    items: [
      { href: '/study-skills', label: 'Study skills', icon: Lightbulb },
      { href: '/neurodivergent-guide', label: 'Neurodivergent guide', icon: Brain },
      { href: '/blog', label: 'Blog', icon: Newspaper },
    ],
  },
  {
    title: 'The Nurse Lab',
    items: [
      { href: '/', label: 'Home', icon: Home },
      { href: '/pricing', label: 'Pricing', icon: CreditCard },
      { href: '/about', label: 'About', icon: Info },
      { href: '/contact', label: 'Contact', icon: Mail },
    ],
  },
];

function useNightMode(): [boolean, (night: boolean) => void] {
  const [night, setNight] = useState(false);
  useEffect(() => {
    const sync = () => {
      try { setNight(readA11ySettingsFromStorage(window.localStorage).theme === 'night'); } catch { /* storage blocked */ }
    };
    sync();
    window.addEventListener(A11Y_CHANGE_EVENT, sync);
    return () => window.removeEventListener(A11Y_CHANGE_EVENT, sync);
  }, []);
  const set = (next: boolean) => {
    setNight(next);
    try {
      const s = { ...readA11ySettingsFromStorage(window.localStorage), theme: next ? 'night' as const : 'default' as const };
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(s));
      applyA11ySettingsToRoot(document.documentElement, s);
      window.dispatchEvent(new CustomEvent(A11Y_CHANGE_EVENT, { detail: s }));
    } catch { /* private mode: the page still flips for this visit */ }
  };
  return [night, set];
}

function NavList({ isActive, onNavigate }: { isActive: (href: string) => boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="ss-nav">
      {GROUPS.map((g) => (
        <div key={g.title} className="ss-group">
          <div className="ss-group-title">{g.title}</div>
          {g.items.map((it) => {
            const link = (
              <Link key={it.href} href={it.href} onClick={onNavigate} aria-current={isActive(it.href) ? 'page' : undefined} className="ss-link">
                <it.icon aria-hidden="true" size={17} strokeWidth={1.75} />
                <span>{it.label}</span>
              </Link>
            );
            return it.signedIn ? <SignedIn key={it.href}>{link}</SignedIn> : link;
          })}
        </div>
      ))}
    </nav>
  );
}

function Footer({ night, setNight, onNavigate }: { night: boolean; setNight: (n: boolean) => void; onNavigate?: () => void }) {
  return (
    <div className="ss-foot">
      <SignedIn>
        <button type="button" className="ss-search" onClick={() => window.dispatchEvent(new Event('open-command-palette'))}>
          <Search size={15} aria-hidden="true" /> <span>Search</span> <kbd>⌘K</kbd>
        </button>
      </SignedIn>
      <div className="ss-theme" role="radiogroup" aria-label="Theme">
        <button type="button" role="radio" aria-checked={!night} onClick={() => setNight(false)}><Sun size={14} aria-hidden="true" /> Light</button>
        <button type="button" role="radio" aria-checked={night} onClick={() => setNight(true)}><Moon size={14} aria-hidden="true" /> Dark</button>
      </div>
      <SignedIn>
        <div className="ss-account">
          <UserButton afterSwitchSessionUrl="/" appearance={{ elements: { avatarBox: 'w-8 h-8' } }} />
          <Link href="/account" onClick={onNavigate}>Account</Link>
        </div>
      </SignedIn>
      <SignedOut>
        <div className="ss-cta">
          <Link href="/sign-in" className="ss-btn" onClick={onNavigate}>Sign in</Link>
          <Link href="/pricing" className="ss-btn ss-btn-solid" onClick={onNavigate}>Get started</Link>
        </div>
      </SignedOut>
    </div>
  );
}

export default function SiteShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const [night, setNight] = useNightMode();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));

  // Close the drawer on navigation, on Escape, and stop the page scrolling under it.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open]);

  const brand = (
    <Link href="/" className="ss-brand" aria-label="The Nurse Lab — Home">
      <span className="ss-brand-name">The Nurse <em>Lab</em></span>
    </Link>
  );

  return (
    <div className="ss-root">
      <aside className="ss-aside" aria-label="Site">
        {brand}
        <NavList isActive={isActive} />
        <Footer night={night} setNight={setNight} />
      </aside>

      <header className="ss-top">
        {brand}
        <button type="button" className="ss-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>
      {open && (
        <>
          <div className="ss-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="ss-drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <NavList isActive={isActive} onNavigate={() => setOpen(false)} />
            <Footer night={night} setNight={setNight} onNavigate={() => setOpen(false)} />
          </div>
        </>
      )}

      <div className="ss-main">
        {children}
        {footer}
      </div>
    </div>
  );
}
