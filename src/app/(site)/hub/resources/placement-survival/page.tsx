'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import EditorialSaveButton from '@/components/EditorialSaveButton';
import SelfTestQuiz from '@/components/SelfTestQuiz';
import { SourceLinks } from '@/components/hub/StudyComponents';

// ─── Quiz Data ─────────────────────────────────────────────────────────────────

const quizQuestions = [
  { question: 'How early should you arrive on your first day of placement?', options: ['Exactly on time', '5 minutes early', '15 minutes early', '30 minutes early'], answer: 2 },
  { question: 'What reflective model is suggested for placement learning?', options: ['Driscoll', 'Kolb', 'Gibbs\' Reflective Cycle', 'Johns'], answer: 2 },
  { question: 'If you witness poor practice on placement, what should you do?', options: ['Copy it to fit in', 'Ignore it', 'Report your concerns to your mentor or academic assessor', 'Discuss it on social media'], answer: 2 },
  { question: 'What does the acronym PAD stand for?', options: ['Personal Assessment Document', 'Practice Assessment Document', 'Placement Administration Document', 'Professional Assessment Diary'], answer: 1 },
  { question: 'Which phrase is most helpful when you do not know how to do something?', options: ['"I already know that"', '"I haven\'t done this before, can you show me?"', '"I\'ll figure it out myself"', '"Someone else can do it"'], answer: 1 },
  { question: 'What should you do if you make a mistake on placement?', options: ['Hide it', 'Own it immediately and report honestly', 'Wait until the shift ends', 'Tell another student only'], answer: 1 },
];

// ─── CSS ──────────────────────────────────────────────────────────────────────

const CSS = `

.ps-guide *, .ps-guide *::before, .ps-guide *::after { box-sizing: border-box; box-shadow: none !important; }

.ps-guide {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 300;
  background: var(--surface-page);
  color: var(--ink-mid);
  line-height: 1.6;
  min-height: 100vh;
}

.ps-wrap {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 48px 64px;
}

/* Back nav */
.ps-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-faint);
  text-decoration: none;
  margin-bottom: 44px;
}
.ps-back:hover { color: var(--ink-soft); }
.ps-back-arrow { font-style: normal; }

/* Masthead */
.ps-kicker {
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-bottom: 14px;
}

.ps-headline {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 56px;
  font-weight: 400;
  line-height: 1.08;
  color: var(--ink-strong);
  margin-bottom: 22px;
  letter-spacing: -0.01em;
}

.ps-standfirst {
  font-size: 17px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.68;
  max-width: 680px;
  margin-bottom: 14px;
}

.ps-byline {
  font-size: 10px;
  color: var(--ink-faint);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding-bottom: 24px;
  border-bottom: 0.5px solid var(--hairline-firm);
  margin-bottom: 36px;
}

/* Pearl */
.ps-pearl {
  background: var(--amber-50);
  padding: 14px 18px;
  border-radius: var(--radius-box);
}

.ps-pearl-label {
  font-size: 8px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--amber-800);
  margin-bottom: 6px;
}

.ps-pearl p {
  font-size: 12px;
  color: var(--amber-800);
  line-height: 1.6;
  font-weight: 300;
  margin: 0;
}

/* Step sections */
.ps-step {
  display: grid;
  grid-template-columns: 96px 1fr;
  margin-bottom: 36px;
  border-top: 0.5px solid var(--hairline-firm);
  padding-top: 24px;
}

.ps-step-sidebar {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-right: 24px;
  border-right: 0.5px solid var(--hairline-firm);
  padding-top: 4px;
}

.ps-step-letter {
  font-family: 'Playfair Display', serif;
  font-size: 72px;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  margin-bottom: 10px;
}

.ps-step-badge {
  font-size: 8px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: var(--radius-box);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 400;
}

.ps-step-content {
  padding-left: 32px;
}

.ps-step-name {
  font-family: 'Playfair Display', serif;
  font-size: 24px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 3px;
  line-height: 1.2;
}

.ps-step-question {
  font-size: 13px;
  font-style: italic;
  color: var(--ink-faint);
  margin-bottom: 22px;
}

/* 4-column content grid */
.ps-content-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 18px;
  border-radius: var(--radius-box);
}

.ps-content-col {
  padding: 14px 14px 18px;
  border-right: 0.5px solid var(--hairline-firm);
}
.ps-content-col:last-child { border-right: none; }

.ps-col-header {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-faint);
  padding-bottom: 9px;
  margin-bottom: 11px;
  border-bottom: 0.5px solid var(--hairline-firm);
}

.ps-col-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.ps-col-list li {
  font-size: 12px;
  color: var(--ink-soft);
  line-height: 1.55;
  padding: 2px 0;
  font-weight: 300;
  padding-left: 10px;
  position: relative;
}
.ps-col-list li::before {
  content: '–';
  position: absolute;
  left: 0;
  color: var(--ink-faint);
}

/* 2-column grid */
.ps-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 18px;
  border-radius: var(--radius-box);
}

.ps-grid-2-col {
  padding: 14px 14px 18px;
  border-right: 0.5px solid var(--hairline-firm);
}
.ps-grid-2-col:last-child { border-right: none; }

/* Red flags */
.ps-redflags-label {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--red-600);
  margin-bottom: 7px;
}

.ps-redflags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 14px;
}

.ps-red-pill {
  font-size: 11px;
  background: var(--red-50);
  color: var(--red-600);
  padding: 3px 11px;
  border-radius: var(--radius-box);
  font-weight: 300;
}

/* Golden rules grid */
.ps-golden {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 60px;
  border-radius: var(--radius-box);
}

.ps-golden-cell {
  padding: 22px 20px 24px;
  border-right: 0.5px solid var(--hairline-firm);
}
.ps-golden-cell:last-child { border-right: none; }

.ps-golden-numeral {
  font-family: 'Playfair Display', serif;
  font-size: 30px;
  font-style: italic;
  color: var(--hairline-firm);
  display: block;
  margin-bottom: 6px;
  line-height: 1;
}

.ps-golden-title {
  font-size: 10px;
  font-weight: 400;
  color: var(--ink-mid);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 7px;
}

.ps-golden-text {
  font-size: 12px;
  color: #777;
  line-height: 1.55;
  font-weight: 300;
}

/* Section headings */
.ps-section-title {
  font-family: 'Playfair Display', serif;
  font-size: 22px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 18px;
  padding-top: 24px;
  margin-top: 36px;
  padding-bottom: 16px;
  border-top: 0.5px solid var(--hairline-firm);
  border-bottom: 0.5px solid var(--hairline-firm);
}

/* Challenge cards */
.ps-challenge {
  border: 0.5px solid var(--hairline-firm);
  padding: 16px 20px;
  margin-bottom: 6px;
  border-radius: var(--radius-box);
}

.ps-challenge-title {
  font-family: 'Playfair Display', serif;
  font-size: 14px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 4px;
}

.ps-challenge-text {
  font-size: 12px;
  color: var(--ink-soft);
  font-weight: 300;
  line-height: 1.6;
  margin: 0;
}

/* Step colour system */
.ps-letter-1 { color: var(--blue-600); }
.ps-badge-1 { background: var(--blue-50); color: var(--blue-800); }
.ps-letter-2 { color: var(--teal-600); }
.ps-badge-2 { background: var(--teal-50); color: var(--teal-800); }
.ps-letter-3 { color: var(--coral-600); }
.ps-badge-3 { background: var(--coral-50); color: var(--coral-800); }
.ps-letter-4 { color: var(--purple-600); }
.ps-badge-4 { background: var(--purple-50); color: var(--purple-800); }
.ps-letter-5 { color: var(--gray-600); }
.ps-badge-5 { background: var(--surface-sunken); color: var(--gray-800); }
.ps-letter-6 { color: var(--warm-ink); }
.ps-badge-6 { background: var(--surface-sunken); color: var(--warm-ink-deep); }

/* Responsive */
@media (max-width: 800px) {
  .ps-wrap { padding: 24px 18px 60px; }
  .ps-headline { font-size: 32px; }
  .ps-step { grid-template-columns: 1fr; }
  .ps-step-sidebar {
    flex-direction: row;
    align-items: center;
    gap: 12px;
    border-right: none;
    border-bottom: 0.5px solid var(--hairline-firm);
    padding-bottom: 14px;
    margin-bottom: 18px;
    padding-right: 0;
  }
  .ps-step-content { padding-left: 0; }
  .ps-content-grid { grid-template-columns: 1fr 1fr; }
  .ps-content-col:nth-child(2) { border-right: none; }
  .ps-content-col:nth-child(n+3) { border-top: 0.5px solid var(--hairline-firm); }
  .ps-golden { grid-template-columns: 1fr 1fr; }
  .ps-golden-cell:nth-child(2) { border-right: none; }
  .ps-golden-cell:nth-child(n+3) { border-top: 0.5px solid var(--hairline-firm); }
  .ps-grid-2 { grid-template-columns: 1fr; }
  .ps-grid-2-col { border-right: none; border-bottom: 0.5px solid var(--hairline-firm); }
  .ps-grid-2-col:last-child { border-bottom: none; }
}
/* ── Polish layer ───────────────────────────────────────────── */
.ps-kicker { color: var(--gold-deep, #8a7350); }
.ps-headline { font-size: 56px; }
.ps-byline { border-bottom: none; padding-bottom: 6px; margin-bottom: 0; }
.ps-pulse { display: block; width: 100%; height: 40px; margin-bottom: 40px; overflow: visible; }
.ps-pulse path { stroke: var(--gold, #cbae78); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: ps-pulse-draw 2.6s ease-out 0.3s forwards; }
@keyframes ps-pulse-draw { to { stroke-dashoffset: 0; } }
.ps-golden { gap: 14px; border: none; }
.ps-golden-cell { border: 0.5px solid var(--hairline-firm); border-radius: var(--radius-box); background: var(--surface-page); transition: transform 0.2s ease, border-color 0.2s ease; }
.ps-golden-cell:last-child { border-right: 0.5px solid var(--hairline-firm); }
.ps-golden-cell:hover { transform: translateY(-2px); border-color: var(--gold); }
.ps-golden-numeral { color: var(--gold); font-size: 34px; }
.ps-section-title { border: none; padding: 18px 0 0; margin-top: 56px; font-size: 28px; position: relative; }
.ps-section-title::before { content: ''; position: absolute; top: 0; left: 0; width: 44px; height: 3px; border-radius: 999px; background: var(--gold); }
.ps-content-grid, .ps-table { border-radius: var(--radius-box); }
.ps-content-grid { overflow: hidden; border-color: var(--hairline-firm); }
.ps-table { border-collapse: separate; border-spacing: 0; overflow: hidden; border-color: var(--hairline-firm); }
.ps-table th { background: transparent; color: var(--gold-deep, #8a7350); border-bottom-color: var(--hairline-firm); }
.ps-table td { padding-top: 12px; padding-bottom: 12px; line-height: 1.65; }
.ps-table td:first-child { font-family: 'Playfair Display', Georgia, serif; font-size: 15px; color: var(--ink-strong); }
.ps-table tbody tr:nth-child(even) td { background: rgba(203, 174, 120, 0.06); }
.ps-table tbody tr:hover td { background: rgba(203, 174, 120, 0.14); }
.ps-step { border-top-color: var(--hairline-soft); }
.ps-step-letter { text-shadow: none; }
.ps-step-name { font-size: 34px; }
.ps-step-badge, .ps-red-pill { border-radius: 999px; }
.ps-pearl { background: transparent; border: 0.5px solid var(--hairline-firm); border-left: 3px solid var(--gold); border-radius: var(--radius-box); padding: 18px 24px; }
.ps-pearl-label { color: var(--gold-deep, #8a7350); font-size: 10px; letter-spacing: 0.18em; margin-bottom: 8px; }
.ps-pearl p { color: var(--ink-mid); font-size: 13.5px; line-height: 1.75; }
.ps-diagram { border-radius: var(--radius-box); border-color: var(--hairline-firm); background: var(--surface-page); }
.ps-reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.ps-reveal.is-in { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .ps-pulse path { animation: none; stroke-dashoffset: 0; }
  .ps-reveal { opacity: 1; transform: none; transition: none; }
}
@media (max-width: 860px) { .ps-headline { font-size: 36px; } .ps-step-name { font-size: 26px; } }
`;

// ─── Data ─────────────────────────────────────────────────────────────────────

const SECTIONS = [
  {
    num: '1',
    colour: '1',
    name: 'Before Placement Starts',
    subtitle: 'What to sort before day one so you can walk in feeling ready.',
    cols: [
      {
        header: 'Contact & confirm',
        items: [
          'Call or email your placement area',
          'Confirm start time and location',
          'Ask about parking or public transport',
          'Check dress code and uniform policy',
        ],
      },
      {
        header: 'Prepare your kit',
        items: [
          'Clean, ironed uniform',
          'Appropriate footwear',
          'Check Trust policy on jewellery',
          'Pen (black), small notebook',
          'Fob watch, ID badge',
          'Snacks, water bottle',
        ],
      },
      {
        header: 'Know the placement',
        items: [
          'Look up the ward or unit area',
          'Review common conditions seen there',
          'Familiarise yourself with routines',
          'Learn the words used on that ward',
        ],
      },
      {
        header: 'Documents & route',
        items: [
          'Check your PAD or ePAD',
          'Know what you need to achieve',
          'Plan your route in advance',
          'Do a practice run if possible',
          'Account for traffic and parking',
        ],
      },
    ],
    redFlags: [],
    pearl: null,
  },
  {
    num: '2',
    colour: '2',
    name: 'Your First Day',
    subtitle: 'The first day is mostly about getting your bearings, not proving yourself.',
    cols: [
      {
        header: 'Arrive & settle',
        items: [
          'Arrive 15 minutes early',
          'Find where to go and sign in',
          'Settle your nerves',
        ],
      },
      {
        header: 'Introduce yourself',
        items: [
          '"Hi, I\'m [name], a Year [X] student nurse"',
          '"This is my first day"',
          'Meet your mentor or supervisor',
          'Discuss learning objectives together',
        ],
      },
      {
        header: 'Orientation',
        items: [
          'Get a tour of the ward',
          'Fire exits and toilets',
          'Staff room and supplies',
          'Emergency equipment location',
        ],
      },
      {
        header: 'Record key info',
        items: [
          'Ward phone number',
          'Key contacts list',
          'Handover times',
          'Meal break times',
          'Observe and absorb on day one',
        ],
      },
    ],
    redFlags: [],
    pearl: null,
  },
  {
    num: '3',
    colour: '3',
    name: 'Building Relationships',
    subtitle: 'The working relationships that make placement work well.',
    cols: [
      {
        header: 'With your mentor',
        items: [
          'Be proactive, do not wait to be told',
          'Ask for feedback regularly',
          'Share your learning objectives early',
          'Be honest about what you can and cannot do',
          'Thank them for their time and teaching',
        ],
      },
      {
        header: 'With the team',
        items: [
          'Learn everyone\'s names (write them down)',
          'Offer help with small tasks',
          'Be reliable and follow through',
          'Show enthusiasm and willingness',
          'Respect all roles: HCAs, cleaners, porters',
        ],
      },
      {
        header: 'With patients',
        items: [
          'Introduce yourself clearly with your role',
          'Use their preferred name (ask)',
          'Make eye contact and actively listen',
          'Explain what you are doing and why',
          'Maintain privacy and dignity always',
        ],
      },
      {
        header: 'Magic phrases',
        items: [
          '"Can I help with that?"',
          '"I haven\'t done this before, can you show me?"',
          '"I\'m not sure, let me find out"',
          '"Can I observe this procedure?"',
          '"Could you give me some feedback?"',
          '"Is there anything else I can do?"',
          '"Thank you for showing me that"',
          '"I need to escalate this"',
        ],
      },
    ],
    redFlags: [],
    pearl: null,
  },
  {
    num: '4',
    colour: '4',
    name: 'Common Challenges',
    subtitle: 'What usually goes wrong, and what to do about it.',
    cols: [],
    challenges: [
      { challenge: 'Feeling like you\'re in the way', solution: 'This is normal. Ask "where would be helpful for me to stand?" Stay close to your mentor. Offer to get supplies or help with small tasks.' },
      { challenge: 'Not knowing what to do', solution: 'Ask. "What would you like me to focus on today?" Use quiet time to review notes, read care plans, or observe documentation.' },
      { challenge: 'Difficult mentor relationship', solution: 'Stay professional. Try to understand their perspective. If serious, speak to your Academic Assessor or placement coordinator early.' },
      { challenge: 'Witnessing poor practice', solution: 'Do not copy it. Speak to your mentor or academic if unsure. Remember your duty to report concerns about patient safety.' },
      { challenge: 'Making a mistake', solution: 'Own it immediately. Report it honestly. Learn from it. Everyone makes mistakes \u2014 it is how you handle them that matters.' },
      { challenge: 'Emotional situations', solution: 'It is okay to be affected. Take a moment if needed. Debrief with your mentor. Reflect on it. Seek support if struggling.' },
      { challenge: 'Long shifts and exhaustion', solution: 'Prepare food in advance. Stay hydrated. Rest on days off. It gets easier as you adjust.' },
    ],
    redFlags: [
      'Patient safety concern',
      'Bullying or harassment',
      'Witnessed malpractice',
      'You feel unsafe',
      'Mental health struggling',
      'Needlestick injury',
      'Placement breakdown',
    ],
    pearl: null,
  },
  {
    num: '5',
    colour: '5',
    name: 'Maximising Your Learning',
    subtitle: 'How to get more out of every shift.',
    cols: [
      {
        header: 'Clinical learning',
        items: [
          'Follow a patient\'s full journey',
          'Admission to discharge gives big-picture understanding',
          'Attend MDT meetings and ward rounds',
          'See how the team communicates and decides',
        ],
      },
      {
        header: 'Active questioning',
        items: [
          'Ask "why" questions',
          '"Why do we check that?"',
          '"Why is this medication given?"',
          'Practice skills as often as possible',
          'Repetition builds confidence and competence',
        ],
      },
      {
        header: 'Use quiet time',
        items: [
          'Review patient notes',
          'Learn the language of the ward',
          'Read how conditions progress',
          'Study policies and procedures',
          'Ask questions about equipment',
        ],
      },
      {
        header: 'PAD & documentation',
        items: [
          'Review your PAD before each placement',
          'Schedule regular meetings with your mentor',
          'Document experiences as you go',
          'Be specific with evidence (use STAR)',
          'Get feedback in writing',
          'Never forge signatures or evidence',
        ],
      },
    ],
    redFlags: [],
    pearl: 'Use Gibbs\' Reflective Cycle as a simple structure: what happened, how you felt, what went well or badly, what it meant, and what you would do next time. Even a short reflection after an important shift often locks in the learning better than just replaying it in your head all evening.',
  },
  {
    num: '6',
    colour: '6',
    name: 'Self-Care on Placement',
    subtitle: 'Looking after yourself so you can look after others.',
    cols: [
      {
        header: 'Physical',
        items: [
          'Eat properly',
          'Stay hydrated',
          'Wear comfortable shoes',
          'Rest on days off',
        ],
      },
      {
        header: 'Emotional',
        items: [
          'Debrief after tough shifts',
          'Talk to someone you trust',
          'It is okay to cry',
          'Seek support if struggling',
        ],
      },
      {
        header: 'Social',
        items: [
          'Stay connected with friends and family',
          'Do not isolate yourself',
          'Share experiences with peers',
        ],
      },
      {
        header: 'Practical',
        items: [
          'Meal prep in advance',
          'Sort uniform the night before',
          'Plan your commute early',
        ],
      },
    ],
    redFlags: [],
    pearl: 'It is okay to have bad days. They do not define you. Imposter syndrome is common, asking for help is a strength, and every registered nurse was once brand new on placement too.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function PlacementSurvivalPage() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('.ps-guide .ps-step, .ps-guide .ps-diagram, .ps-guide .ps-golden-cell, .ps-guide .ps-pearl'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('ps-reveal'); io.observe(el); }
    });
    return () => io.disconnect();
  }, []);

  return (
    <div className="ps-guide">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="ps-wrap">
        {/* Back nav */}
        <Link href="/hub" className="ps-back">
          <span className="ps-back-arrow">&larr;</span>
          Children&apos;s Nursing Hub
        </Link>

        {/* Masthead */}
        <p className="ps-kicker">Children&apos;s Nursing &middot; Free Resource</p>
        <h1 className="ps-headline">Placement Survival Guide</h1>
        <p className="ps-standfirst">
          The placement advice students usually want someone to say plainly, from the night before to the awkward first week.
        </p>
        <p className="ps-byline">The Nurse Lab · Nursing Hub</p>
        <svg className="ps-pulse" viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,30 L180,30 L196,30 L204,24 L212,30 L232,30 L238,36 L246,4 L254,44 L260,30 L280,30 L296,20 L312,30 L520,30 L536,30 L544,24 L552,30 L572,30 L578,36 L586,4 L594,44 L600,30 L620,30 L636,20 L652,30 L1000,30" fill="none" pathLength={1} />
        </svg>
        <EditorialSaveButton
          hubItemId="placement-survival"
          hubItemTitle="Placement Survival Guide"
        />

        <div className="ps-pearl" style={{ marginBottom: '40px' }}>
          <p className="ps-pearl-label">Student note</p>
          <p>This page is written for the moments students usually overthink: what to bring, what to say, how to ask for help, and what to do when placement feels awkward, exposing, or overwhelming.</p>
        </div>

        {/* Golden rules */}
        <div className="ps-golden">
          {[
            {
              n: '01',
              title: 'Be proactive',
              text: 'Do not wait to be told what to do. Offer help, ask questions, and show that you want to learn.',
            },
            {
              n: '02',
              title: 'Stay honest',
              text: 'Say what you can and cannot do. Admitting you need help is always safer than pretending you do not.',
            },
            {
              n: '03',
              title: 'Reflect early',
              text: 'Write short reflections after important shifts. They build your portfolio and help you process what happened.',
            },
            {
              n: '04',
              title: 'Ask for feedback',
              text: 'Do not wait until the end of placement. Regular check-ins keep surprises out of your final assessment.',
            },
          ].map((cell) => (
            <div key={cell.n} className="ps-golden-cell">
              <span className="ps-golden-numeral">{cell.n}</span>
              <p className="ps-golden-title">{cell.title}</p>
              <p className="ps-golden-text">{cell.text}</p>
            </div>
          ))}
        </div>

        {/* Step sections */}
        {SECTIONS.map((section) => (
          <div key={section.num} className="ps-step">
            {/* Sidebar */}
            <div className="ps-step-sidebar">
              <span className={`ps-step-letter ps-letter-${section.colour}`}>{section.num}</span>
              <span className={`ps-step-badge ps-badge-${section.colour}`}>{section.name}</span>
            </div>

            {/* Content */}
            <div className="ps-step-content">
              <h2 className="ps-step-name">{section.name}</h2>
              <p className="ps-step-question">{section.subtitle}</p>

              {/* 4-col grid */}
              {section.cols.length > 0 && (
                <div className="ps-content-grid">
                  {section.cols.map((col) => (
                    <div key={col.header} className="ps-content-col">
                      <p className="ps-col-header">{col.header}</p>
                      <ul className="ps-col-list">
                        {col.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Challenge cards (section 4) */}
              {'challenges' in section && section.challenges && (
                <div style={{ marginBottom: '18px' }}>
                  {section.challenges.map((item: { challenge: string; solution: string }) => (
                    <div key={item.challenge} className="ps-challenge">
                      <p className="ps-challenge-title">{item.challenge}</p>
                      <p className="ps-challenge-text">{item.solution}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Red flags */}
              {section.redFlags.length > 0 && (
                <>
                  <p className="ps-redflags-label">When to escalate</p>
                  <div className="ps-redflags">
                    {section.redFlags.map((flag) => (
                      <span key={flag} className="ps-red-pill">{flag}</span>
                    ))}
                  </div>
                </>
              )}

              {/* Pearl */}
              {section.pearl && (
                <div className="ps-pearl">
                  <p className="ps-pearl-label">Clinical pearl</p>
                  <p>{section.pearl}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

        <SelfTestQuiz title="Test Yourself: Placement Survival" questions={quizQuestions} />

        <SourceLinks sources={[
          { citation: 'NMC (2018)', title: 'The Code: Professional standards of practice and behaviour for nurses', href: 'https://www.nmc.org.uk/standards/code/' },
          { citation: 'NMC (2018)', title: 'Standards for student supervision and assessment', href: 'https://www.nmc.org.uk/standards-for-education-and-training/standards-for-student-supervision-and-assessment/' },
          { citation: 'RCN', title: 'Student and learner resources', href: 'https://www.rcn.org.uk/' },
        ]} />
    </div>
  );
}
