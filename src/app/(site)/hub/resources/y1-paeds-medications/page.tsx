'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import EditorialSaveButton from '@/components/EditorialSaveButton';
import SelfTestQuiz from '@/components/SelfTestQuiz';
import { SourceLinks } from '@/components/hub/StudyComponents';

// ─── Quiz Data ─────────────────────────────────────────────────────────────────

const quizQuestions = [
  { question: 'How are most paediatric drug doses calculated?', options: ['By age alone', 'By weight in kilograms', 'By height', 'By body surface area only'], answer: 1 },
  { question: 'What is the reference source for paediatric drug doses in the UK?', options: ['BNF for Adults', 'MIMS', 'BNF for Children (BNFC)', 'WHO drug guide'], answer: 2 },
  { question: 'Why must you NEVER abbreviate "units" as "U"?', options: ['It is not medical terminology', 'It can be misread as "0", causing a 10-fold overdose', 'It saves too little time', 'Pharmacists reject it'], answer: 1 },
  { question: 'What is the paracetamol dose for children?', options: ['10 mg/kg', '15 mg/kg every 4\u20136 hours', '20 mg/kg every 2 hours', '5 mg/kg every 8 hours'], answer: 1 },
  { question: 'What should always be co-prescribed with opioids?', options: ['Antibiotics', 'A laxative', 'An antihistamine', 'A vitamin supplement'], answer: 1 },
  { question: 'What syringe type must be used for insulin?', options: ['Standard syringe', 'Insulin syringe only', 'Any syringe with markings', 'The largest available'], answer: 1 },
  { question: 'How many people must independently check high-risk medications?', options: ['1', '2', '3', 'It depends on the ward'], answer: 1 },
  { question: 'If you make a medication error in an OSCE, what should you do?', options: ['Pretend it did not happen', 'Acknowledge it and state you would report it', 'Ask to restart the station', 'Blame the prescription'], answer: 1 },
];

// ─── CSS ──────────────────────────────────────────────────────────────────────

const CSS = `

.pm-guide *, .pm-guide *::before, .pm-guide *::after { box-sizing: border-box; box-shadow: none !important; }

.pm-guide {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 300;
  background: var(--surface-page);
  color: var(--ink-mid);
  line-height: 1.6;
  min-height: 100vh;
}

.pm-wrap {
  max-width: 1180px;
  margin: 0 auto;
  padding: 32px 48px 64px;
}

.pm-back {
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
.pm-back:hover { color: var(--ink-soft); }

.pm-kicker {
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ink-faint);
  margin-bottom: 14px;
}

.pm-headline {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 56px;
  font-weight: 400;
  line-height: 1.08;
  color: var(--ink-strong);
  margin-bottom: 22px;
  letter-spacing: -0.01em;
}

.pm-standfirst {
  font-size: 17px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.68;
  max-width: 680px;
  margin-bottom: 14px;
}

.pm-byline {
  font-size: 10px;
  color: var(--ink-faint);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding-bottom: 24px;
  border-bottom: 0.5px solid var(--hairline-firm);
  margin-bottom: 36px;
}

/* Principles grid */
.pm-principles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 60px;
  border-radius: var(--radius-box);
}
.pm-principle-cell {
  padding: 22px 20px 24px;
  border-right: 0.5px solid var(--hairline-firm);
}
.pm-principle-cell:last-child { border-right: none; }
.pm-principle-numeral {
  font-family: 'Playfair Display', serif;
  font-size: 30px;
  font-style: italic;
  color: var(--hairline-firm);
  display: block;
  margin-bottom: 6px;
  line-height: 1;
}
.pm-principle-title {
  font-size: 10px;
  font-weight: 400;
  color: var(--ink-mid);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 7px;
}
.pm-principle-text {
  font-size: 12px;
  color: #777;
  line-height: 1.55;
  font-weight: 300;
}

/* Section steps */
.pm-section {
  display: grid;
  grid-template-columns: 96px 1fr;
  margin-bottom: 36px;
  border-top: 0.5px solid var(--hairline-firm);
  padding-top: 24px;
}
.pm-section-sidebar {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-right: 24px;
  border-right: 0.5px solid var(--hairline-firm);
  padding-top: 4px;
}
.pm-section-numeral {
  font-family: 'Playfair Display', serif;
  font-size: 72px;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  margin-bottom: 10px;
}
.pm-section-badge {
  font-size: 8px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: var(--radius-box);
  font-family: 'Inter', -apple-system, sans-serif;
  font-weight: 400;
}
.pm-section-content { padding-left: 32px; }
.pm-section-name {
  font-family: 'Playfair Display', serif;
  font-size: 24px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 3px;
  line-height: 1.2;
}
.pm-section-sub {
  font-size: 13px;
  font-style: italic;
  color: var(--ink-faint);
  margin-bottom: 22px;
}

/* Content grid */
.pm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 18px;
  border-radius: var(--radius-box);
}
.pm-col {
  padding: 14px 14px 18px;
  border-right: 0.5px solid var(--hairline-firm);
}
.pm-col:last-child { border-right: none; }
.pm-col-header {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-faint);
  padding-bottom: 9px;
  margin-bottom: 11px;
  border-bottom: 0.5px solid var(--hairline-firm);
}
.pm-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pm-list li {
  font-size: 12px;
  color: var(--ink-soft);
  line-height: 1.55;
  padding: 2px 0 2px 10px;
  font-weight: 300;
  position: relative;
}
.pm-list li::before { content: '–'; position: absolute; left: 0; color: var(--ink-faint); }

/* Danger pills */
.pm-danger-label {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--red-600);
  margin-bottom: 7px;
}
.pm-danger-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 14px; }
.pm-danger-pill {
  font-size: 11px;
  background: var(--red-50);
  color: var(--red-600);
  padding: 3px 11px;
  border-radius: var(--radius-box);
  font-weight: 300;
}

/* Pearl */
.pm-pearl {
  background: var(--amber-50);
  padding: 14px 18px;
  margin-bottom: 18px;
}
.pm-pearl-label {
  font-size: 8px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--amber-800);
  margin-bottom: 6px;
}
.pm-pearl p { font-size: 12px; color: var(--amber-800); line-height: 1.6; font-weight: 300; margin: 0; }

/* Tip */
.pm-tip { background: var(--state-correct-surface); padding: 14px 18px; margin-bottom: 18px; }
.pm-tip-label { font-size: 8px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--teal-600); margin-bottom: 6px; }
.pm-tip p { font-size: 12px; color: var(--teal-600); line-height: 1.6; font-weight: 300; margin: 0; }

/* Section heading */
.pm-heading {
  font-family: 'Playfair Display', serif;
  font-size: 22px;
  font-weight: 400;
  color: var(--ink-strong);
  padding-top: 24px;
  margin-top: 36px;
  padding-bottom: 16px;
  margin-bottom: 18px;
  border-top: 0.5px solid var(--hairline-firm);
  border-bottom: 0.5px solid var(--hairline-firm);
}

/* Table */
.pm-table {
  width: 100%;
  border-collapse: collapse;
  border: 0.5px solid var(--hairline-firm);
  margin-bottom: 24px;
}
.pm-table th {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-faint);
  font-weight: 400;
  padding: 11px 16px;
  border-bottom: 0.5px solid var(--hairline-firm);
  border-right: 0.5px solid var(--hairline-firm);
  text-align: left;
  background: var(--surface-sunken);
  font-family: 'Inter', -apple-system, sans-serif;
}
.pm-table th:last-child { border-right: none; }
.pm-table td {
  padding: 10px 16px;
  font-size: 12px;
  color: var(--ink-soft);
  border-bottom: 0.5px solid var(--hairline-soft);
  border-right: 0.5px solid var(--hairline-soft);
  font-weight: 300;
  line-height: 1.55;
  vertical-align: top;
}
.pm-table td:last-child { border-right: none; }
.pm-table tr:last-child td { border-bottom: none; }
.pm-table td:first-child { font-weight: 500; color: var(--ink-mid); }

/* Colour system */
.pm-num-1 { color: var(--blue-600); }
.pm-badge-1 { background: var(--blue-50); color: var(--blue-800); }
.pm-num-2 { color: var(--teal-600); }
.pm-badge-2 { background: var(--teal-50); color: var(--teal-800); }
.pm-num-3 { color: var(--coral-600); }
.pm-badge-3 { background: var(--coral-50); color: var(--coral-800); }
.pm-num-4 { color: var(--purple-600); }
.pm-badge-4 { background: var(--purple-50); color: var(--purple-800); }
.pm-num-5 { color: var(--gray-600); }
.pm-badge-5 { background: var(--surface-sunken); color: var(--gray-800); }

@media (max-width: 768px) {
  .pm-wrap { padding: 24px 20px 60px; }
  .pm-headline { font-size: 36px; }
  .pm-section { grid-template-columns: 1fr; }
  .pm-section-sidebar { flex-direction: row; align-items: center; gap: 12px; padding-right: 0; border-right: none; padding-bottom: 16px; margin-bottom: 16px; border-bottom: 0.5px solid var(--hairline-firm); }
  .pm-section-numeral { font-size: 48px; }
  .pm-section-content { padding-left: 0; }
  .pm-grid { grid-template-columns: 1fr 1fr; }
  .pm-col { border-bottom: 0.5px solid var(--hairline-firm); }
  .pm-principles { grid-template-columns: 1fr 1fr; }
  .pm-principle-cell { border-bottom: 0.5px solid var(--hairline-firm); }
}
/* ── Polish layer ───────────────────────────────────────────── */
.pm-kicker { color: var(--gold-deep, #8a7350); }
.pm-headline { font-size: 56px; }
.pm-byline { border-bottom: none; padding-bottom: 6px; margin-bottom: 0; }
.pm-pulse { display: block; width: 100%; height: 40px; margin-bottom: 40px; overflow: visible; }
.pm-pulse path { stroke: var(--gold, #cbae78); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: pm-pulse-draw 2.6s ease-out 0.3s forwards; }
@keyframes pm-pulse-draw { to { stroke-dashoffset: 0; } }
.pm-golden { gap: 14px; border: none; }
.pm-golden-cell { border: 0.5px solid var(--hairline-firm); border-radius: var(--radius-box); background: var(--surface-page); transition: transform 0.2s ease, border-color 0.2s ease; }
.pm-golden-cell:last-child { border-right: 0.5px solid var(--hairline-firm); }
.pm-golden-cell:hover { transform: translateY(-2px); border-color: var(--gold); }
.pm-golden-numeral { color: var(--gold); font-size: 34px; }
.pm-section-title { border: none; padding: 18px 0 0; margin-top: 56px; font-size: 28px; position: relative; }
.pm-section-title::before { content: ''; position: absolute; top: 0; left: 0; width: 44px; height: 3px; border-radius: 999px; background: var(--gold); }
.pm-content-grid, .pm-table { border-radius: var(--radius-box); }
.pm-content-grid { overflow: hidden; border-color: var(--hairline-firm); }
.pm-table { border-collapse: separate; border-spacing: 0; overflow: hidden; border-color: var(--hairline-firm); }
.pm-table th { background: transparent; color: var(--gold-deep, #8a7350); border-bottom-color: var(--hairline-firm); }
.pm-table td { padding-top: 12px; padding-bottom: 12px; line-height: 1.65; }
.pm-table td:first-child { font-family: 'Playfair Display', Georgia, serif; font-size: 15px; color: var(--ink-strong); }
.pm-table tbody tr:nth-child(even) td { background: rgba(203, 174, 120, 0.06); }
.pm-table tbody tr:hover td { background: rgba(203, 174, 120, 0.14); }
.pm-step { border-top-color: var(--hairline-soft); }
.pm-step-letter { text-shadow: none; }
.pm-step-name { font-size: 34px; }
.pm-step-badge, .pm-red-pill { border-radius: 999px; }
.pm-pearl { background: transparent; border: 0.5px solid var(--hairline-firm); border-left: 3px solid var(--gold); border-radius: var(--radius-box); padding: 18px 24px; }
.pm-pearl-label { color: var(--gold-deep, #8a7350); font-size: 10px; letter-spacing: 0.18em; margin-bottom: 8px; }
.pm-pearl p { color: var(--ink-mid); font-size: 13.5px; line-height: 1.75; }
.pm-diagram { border-radius: var(--radius-box); border-color: var(--hairline-firm); background: var(--surface-page); }
.pm-reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.pm-reveal.is-in { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .pm-pulse path { animation: none; stroke-dashoffset: 0; }
  .pm-reveal { opacity: 1; transform: none; transition: none; }
}
@media (max-width: 860px) { .pm-headline { font-size: 36px; } .pm-step-name { font-size: 26px; } }
`;

// ─── Data ─────────────────────────────────────────────────────────────────────

const PRINCIPLES = [
  { n: '01', title: 'Always weight-based', text: 'Every paediatric dose is calculated per kilogram. Use the most recent weight, measured in kg, before any calculation.' },
  { n: '02', title: 'BNFC is your reference', text: 'The British National Formulary for Children is the definitive source. Check it every time — do not rely on memory for paediatric doses.' },
  { n: '03', title: 'Double-check always', text: 'Two people must independently check high-risk medications. Never skip the second check because you are busy or confident.' },
  { n: '04', title: 'Therapeutic window is narrow', text: 'Children have less margin for error than adults. A small miscalculation in a neonate can cause serious harm. Work slowly and precisely.' },
];

const SECTIONS = [
  {
    numeral: '1',
    colour: '1',
    name: 'Common Paediatric Medications',
    subtitle: 'What are the drugs you will see most on placement?',
    badge: 'Common drugs',
    cols: [
      {
        header: 'Analgesia',
        items: [
          'Paracetamol: 15 mg/kg every 4–6 h (max 4 doses/24 h)',
          'Ibuprofen: 5–10 mg/kg every 6–8 h (max 30 mg/kg/24 h)',
          'Avoid ibuprofen under 3 months, asthma, or dehydration',
          'Morphine: 0.1–0.2 mg/kg — titrate carefully, monitor resp rate',
        ],
      },
      {
        header: 'Antibiotics',
        items: [
          'Amoxicillin: 30–50 mg/kg/day in 3 divided doses',
          'Co-amoxiclav: 30 mg/kg/day (amoxicillin component)',
          'Gentamicin: dose and interval depend on age/weight/renal — always check BNFC',
          'Metronidazole: 7.5 mg/kg three times daily',
        ],
      },
      {
        header: 'Respiratory',
        items: [
          'Salbutamol inhaler: 1–2 puffs (100 mcg each) via spacer',
          'Salbutamol nebuliser: 2.5 mg (<5 years), 5 mg (≥5 years)',
          'Prednisolone: 1–2 mg/kg/day (max 40 mg) for acute asthma',
          'Ipratropium: added to salbutamol in severe wheeze',
        ],
      },
      {
        header: 'Fluids & other',
        items: [
          'Oral rehydration: 50 ml/kg over 4 h for mild dehydration',
          'IV maintenance (Holliday-Segar): 100 ml/kg/day for first 10 kg',
          'Dextrose: 2 ml/kg of 10% for hypoglycaemia (<2.6 mmol/L)',
          'Adrenaline IM (anaphylaxis): 0.01 mg/kg (max 0.5 mg)',
        ],
      },
    ],
    danger: [],
    pearl: 'Always use oral syringes (not spoons) for liquid medicines in children. Spoon measurements are inaccurate. For neonates, draw up in a 1 ml syringe for precision.',
  },
  {
    numeral: '2',
    colour: '2',
    name: 'Drug Calculations',
    subtitle: 'The formulas and worked examples for paediatric meds.',
    badge: 'Calculations',
    cols: [
      {
        header: 'Basic formula',
        items: [
          'What you want ÷ What you have × Volume',
          'Example: need 250 mg, have 500 mg in 10 ml',
          '= 250 ÷ 500 × 10 = 5 ml',
          'Write units clearly at every step',
          'Never round mid-calculation — round at the end',
        ],
      },
      {
        header: 'Weight-based',
        items: [
          'Dose (mg/kg) × weight (kg) = total dose (mg)',
          'Example: 15 mg/kg paracetamol for 12 kg child',
          '= 15 × 12 = 180 mg',
          'Always verify the weight is recent and accurate',
          'Max dose caps apply — check BNFC',
        ],
      },
      {
        header: 'IV rate (ml/hr)',
        items: [
          'Volume (ml) ÷ Time (hours) = rate (ml/hr)',
          'Example: 100 ml over 4 hours',
          '= 100 ÷ 4 = 25 ml/hr',
          'Most pumps take ml/hr — confirm with device',
        ],
      },
      {
        header: 'Infusion & drips',
        items: [
          'Drip rate (drops/min): Volume × drop factor ÷ time (min)',
          'Standard giving set: 20 drops/ml',
          'Paediatric giving set: 60 drops/ml (microdrip)',
          'Example: 120 ml over 60 min, 20 drop factor',
          '= 120 × 20 ÷ 60 = 40 drops/min',
        ],
      },
    ],
    danger: [],
    pearl: 'Unit conversions cause the most errors. 1 g = 1000 mg. 1 mg = 1000 mcg. If a calculated dose looks unusually large or small for a child, stop and recheck before giving anything.',
  },
  {
    numeral: '3',
    colour: '3',
    name: 'High-Risk Medications',
    subtitle: 'Which drugs need the most care, and why?',
    badge: 'High risk',
    cols: [
      {
        header: 'Insulin',
        items: [
          'Risk of hypoglycaemia — double-check dose and route',
          'Units must be written in full, not abbreviated "U" (misread as 0)',
          'Never drawn up in a standard syringe — use insulin syringe only',
          'Blood glucose check before and after administration',
        ],
      },
      {
        header: 'Opioids',
        items: [
          'Morphine: risk of respiratory depression',
          'Titrate slowly — start at lowest effective dose',
          'Monitor respiratory rate closely after each dose',
          'Naloxone must be available and staff must know how to use it',
          'Constipation is near-universal — always prescribe a laxative',
        ],
      },
      {
        header: 'Aminoglycosides',
        items: [
          'Gentamicin: nephrotoxic and ototoxic',
          'Dosing depends on age, weight, and renal function',
          'Drug levels must be checked (trough before dose, peak after)',
          'Dose interval extended in neonates and renal impairment',
          'Always check BNFC — do not estimate',
        ],
      },
      {
        header: 'IV fluids',
        items: [
          'Risk of fluid overload, hyponatraemia, or hypernatraemia',
          'Calculate maintenance requirements carefully (Holliday-Segar)',
          '0.9% saline + 5% glucose most common maintenance solution',
          'Boluses: 10 ml/kg (not adult 250 ml) — reassess after each',
          'Strict fluid balance chart mandatory',
        ],
      },
    ],
    danger: ['Insulin in wrong syringe', 'Opioid without resp monitoring', 'Gentamicin without levels', 'IV bolus at adult dose', 'Units abbreviated as "U"'],
    pearl: null,
  },
  {
    numeral: '4',
    colour: '4',
    name: 'Medicines Management OSCE',
    subtitle: 'What do examiners actually look for?',
    badge: 'OSCE',
    cols: [
      {
        header: 'Before you start',
        items: [
          'Wash hands — both at the start and the end',
          'Check the prescription: name, DOB, drug, dose, route, time',
          'Check allergies — even for familiar drugs',
          'Check expiry date and integrity of packaging',
          'Ask about swallowing ability before giving oral medication',
        ],
      },
      {
        header: '9 Rights check',
        items: [
          'Right patient — ID band, state name and DOB',
          'Right drug — check prescription and indication',
          'Right dose — calculate if needed, check appropriateness',
          'Right route — oral, IV, IM, SC, topical',
          'Right time — frequency and when last given',
          'Right documentation — sign after administration',
          'Right reason, right response, right to refuse',
        ],
      },
      {
        header: 'Calculations in OSCE',
        items: [
          'Talk through your process out loud — examiners mark what they hear',
          'Write the formula, the substitution, and the answer',
          'Check your answer makes clinical sense',
          'State the answer with units: "I would give 5 ml"',
          'If unsure, say so and ask for a second check',
        ],
      },
      {
        header: 'Common mistakes',
        items: [
          'Not checking allergies for "simple" drugs like paracetamol',
          'Leaving medications unattended at the bedside',
          'Decimal errors: write "1 mg" not "1.0 mg"',
          'Crushing modified-release tablets',
          'Not documenting after administration',
          'Failing to acknowledge an error if spotted',
        ],
      },
    ],
    danger: ['Not checking allergies', 'Skipping the second checker', 'Decimal point error', 'Giving without documenting', 'Crushing modified-release tablet'],
    pearl: 'If you make a mistake in an OSCE, acknowledge it clearly: "I have identified an error — I would stop, inform the senior nurse, and complete an incident report." Examiners mark professional response to error, not just error-free performance.',
  },
  {
    numeral: '5',
    colour: '5',
    name: 'Safety, Consent & Documentation',
    subtitle: 'What wraps around every medicines administration?',
    badge: 'Safety',
    cols: [
      {
        header: 'Consent',
        items: [
          'Children under 16 may have Gillick competence to consent to medication',
          'Parental consent usually needed under 16 if not Gillick competent',
          'Parents can refuse treatment — escalate if this puts the child at risk',
          'Document consent discussions clearly',
        ],
      },
      {
        header: 'Covert administration',
        items: [
          'Giving medication hidden in food without the patient\'s knowledge',
          'Only permitted if the patient lacks capacity AND it is in their best interests',
          'Requires a best interests decision and MDT agreement',
          'Must be documented fully — never done informally',
        ],
      },
      {
        header: 'Documentation',
        items: [
          'Sign the drug chart immediately after administration — never before',
          'Record dose given, route, time, and batch number for vaccines',
          'Document refusals and reasons',
          'Record any adverse reactions and report via datix/incident form',
          'Controlled drugs: two signatures always required',
        ],
      },
      {
        header: 'Error management',
        items: [
          'If you make a medication error, tell a senior immediately',
          'Complete an incident report (datix or local equivalent)',
          'Monitor the patient for any adverse effects',
          'Be honest — covering up an error is a serious professional breach',
          'Reflect: what led to the error and what would prevent recurrence',
        ],
      },
    ],
    danger: [],
    pearl: 'Controlled drugs must be counted and signed by two registered practitioners at every administration and at every shift handover. The CD register and the patient\'s drug chart must both be completed before the CD cupboard is locked.',
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Y1PaedsMedicationsPage() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('.pm-guide .pm-step, .pm-guide .pm-diagram, .pm-guide .pm-golden-cell, .pm-guide .pm-pearl'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('pm-reveal'); io.observe(el); }
    });
    return () => io.disconnect();
  }, []);

  return (
    <div className="pm-guide">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="pm-wrap">
        <Link href="/hub/childrens" className="pm-back">
          <span>←</span>
          Children&apos;s Nursing Hub
        </Link>

        <p className="pm-kicker">Medications · Children&apos;s Nursing · Premium</p>
        <h1 className="pm-headline">Y1 Paediatric Medications Guide</h1>
        <p className="pm-standfirst">
          The paediatric meds basics for first year: common drugs and doses, weight-based calculations with worked examples, high-risk medications and why they matter, and what examiners look for in a medicines management OSCE.
        </p>
        <p className="pm-byline">Children&apos;s nursing · Meds &amp; Calculations · The Nurse Lab</p>
        <svg className="pm-pulse" viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,30 L180,30 L196,30 L204,24 L212,30 L232,30 L238,36 L246,4 L254,44 L260,30 L280,30 L296,20 L312,30 L520,30 L536,30 L544,24 L552,30 L572,30 L578,36 L586,4 L594,44 L600,30 L620,30 L636,20 L652,30 L1000,30" fill="none" pathLength={1} />
        </svg>
        <EditorialSaveButton
          hubItemId="18"
          hubItemTitle="Y1 Paediatric Medications Guide"
        />

        <div className="pm-pearl" style={{ marginBottom: '40px' }}>
          <p className="pm-pearl-label">Student note</p>
          <p>Medication errors are the most common cause of serious harm in paediatric nursing. This is not meant to scare you — it is meant to make you slow down, check twice, and always use the BNFC. Confidence in meds comes from doing the process correctly every time, not from doing it quickly.</p>
        </div>

        {/* Core principles */}
        <div className="pm-principles">
          {PRINCIPLES.map((p) => (
            <div key={p.n} className="pm-principle-cell">
              <span className="pm-principle-numeral">{p.n}</span>
              <p className="pm-principle-title">{p.title}</p>
              <p className="pm-principle-text">{p.text}</p>
            </div>
          ))}
        </div>

        {/* Sections */}
        {SECTIONS.map((section) => (
          <div key={section.numeral} className="pm-section">
            <div className="pm-section-sidebar">
              <span className={`pm-section-numeral pm-num-${section.colour}`}>{section.numeral}</span>
              <span className={`pm-section-badge pm-badge-${section.colour}`}>{section.badge}</span>
            </div>
            <div className="pm-section-content">
              <h2 className="pm-section-name">{section.name}</h2>
              <p className="pm-section-sub">{section.subtitle}</p>

              <div className="pm-grid">
                {section.cols.map((col) => (
                  <div key={col.header} className="pm-col">
                    <p className="pm-col-header">{col.header}</p>
                    <ul className="pm-list">
                      {col.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {section.danger.length > 0 && (
                <>
                  <p className="pm-danger-label">Never do this</p>
                  <div className="pm-danger-pills">
                    {section.danger.map((d) => (
                      <span key={d} className="pm-danger-pill">{d}</span>
                    ))}
                  </div>
                </>
              )}

              {section.pearl && (
                <div className="pm-pearl">
                  <p className="pm-pearl-label">Clinical pearl</p>
                  <p>{section.pearl}</p>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Quick reference table */}
        <h2 className="pm-heading">Quick Reference: Common Doses</h2>
        <table className="pm-table">
          <thead>
            <tr>
              <th>Drug</th>
              <th>Route</th>
              <th>Dose</th>
              <th>Frequency</th>
              <th>Key safety point</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Paracetamol', 'Oral / IV / PR', '15 mg/kg', 'Every 4–6 h (max 4 doses/24 h)', 'Check weight; IV dose differs from oral in neonates'],
              ['Ibuprofen', 'Oral', '5–10 mg/kg', 'Every 6–8 h (max 30 mg/kg/24 h)', 'Avoid <3 months, asthma, dehydration, renal impairment'],
              ['Amoxicillin', 'Oral / IV', '30–50 mg/kg/day', '3 divided doses', 'Penicillin allergy — always check'],
              ['Salbutamol', 'Inhaler / nebuliser', '2–10 puffs or 2.5–5 mg', 'As needed / every 20–30 min in acute wheeze', 'Spacer device for inhaler in children <8 years'],
              ['Prednisolone', 'Oral', '1–2 mg/kg/day (max 40 mg)', 'Once daily for 3–5 days', 'Not for routine mild asthma — for acute exacerbation'],
              ['Morphine', 'Oral / IV / SC', '0.1–0.2 mg/kg', 'Every 4 h (IR) — titrate', 'Monitor respiratory rate; have naloxone available'],
              ['Adrenaline (anaphylaxis)', 'IM (anterolateral thigh)', '0.01 mg/kg (max 0.5 mg)', 'Repeat after 5 min if no response', 'Always IM — never IV unless experienced team'],
              ['Oral rehydration', 'Oral', '50 ml/kg over 4 h (mild); 100 ml/kg (moderate)', 'Continuous sips', 'NG route if unable to tolerate oral'],
            ].map(([drug, route, dose, freq, safety]) => (
              <tr key={drug}>
                <td>{drug}</td>
                <td style={{ fontWeight: 300 }}>{route}</td>
                <td style={{ fontWeight: 300 }}>{dose}</td>
                <td style={{ fontWeight: 300 }}>{freq}</td>
                <td style={{ fontWeight: 300 }}>{safety}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pm-tip">
          <p className="pm-tip-label">Always verify</p>
          <p>Doses in this guide are for reference only. Always check the current edition of the BNFC before prescribing or administering any paediatric medication. Local guidelines may differ.</p>
        </div>

        <SelfTestQuiz title="Test Yourself: Paediatric Medications" questions={quizQuestions} />

        <SourceLinks sources={[
          { citation: 'BNFC', title: 'British National Formulary for Children', href: 'https://bnf.nice.org.uk/' },
          { citation: 'RCPCH', title: 'Paediatric clinical guidance and standards', href: 'https://www.rcpch.ac.uk/' },
          { citation: 'NMC (2018)', title: 'The Code: Professional standards of practice and behaviour for nurses', href: 'https://www.nmc.org.uk/standards/code/' },
          { citation: 'NHS England', title: 'Medication safety resources', href: 'https://www.england.nhs.uk/patient-safety/medication-safety/' },
        ]} />
      </div>
    </div>
  );
}
