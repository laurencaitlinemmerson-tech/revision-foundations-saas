export const EDITORIAL_CSS = `

.ed *, .ed *::before, .ed *::after { box-sizing: border-box; }

.ed {
  --ed-paper: var(--surface-page);
  --ed-surface: var(--surface-sunken);
  --ed-cell: var(--surface-raised);
  --ed-ink: var(--ink-strong);
  --ed-body: var(--ink-soft);
  --ed-muted: var(--ink-faint);
  --ed-line: var(--hairline-firm);
  --ed-soft-line: var(--hairline-soft);
  --ed-blue: var(--blue-600);
  --ed-blue-soft: var(--state-info-surface);
  --ed-green: var(--state-correct-text);
  --ed-green-soft: var(--state-correct-surface);
  --ed-gold: var(--amber-800);
  --ed-gold-soft: var(--amber-50);
  --ed-rose: #A14A57;
  --ed-rose-soft: var(--state-incorrect-surface);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 300;
  background: var(--ed-paper);
  color: var(--ed-ink);
  line-height: 1.6;
  min-height: 100vh;
}

.ed-wrap {
  max-width: 980px;
  margin: 0 auto;
  padding: 40px 40px 110px;
}

.ed-header {
  padding-bottom: 32px;
  margin-bottom: 44px;
  border-bottom: 0.5px solid var(--ed-line);
}

.ed-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 0.5px solid var(--ed-soft-line);
}

.ed-body {
  position: relative;
}

/* Back nav */
.ed-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-muted);
  text-decoration: none;
  margin-bottom: 44px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
.ed-back:hover { color: var(--ed-body); }

/* Masthead */
.ed-kicker {
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--ed-muted);
  margin-bottom: 14px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-headline {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(40px, 5.4vw, 58px);
  font-weight: 400;
  line-height: 1.06;
  color: var(--ed-ink);
  margin-bottom: 18px;
  letter-spacing: -0.01em;
  max-width: 760px;
}

.ed-standfirst {
  font-size: 18px;
  font-weight: 300;
  color: var(--ed-body);
  line-height: 1.72;
  max-width: 720px;
  margin-bottom: 0;
}

.ed-byline {
  font-size: 10px;
  color: var(--ed-muted);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

/* Section dividers */
.ed-section-title {
  font-family: 'Playfair Display', serif;
  font-size: clamp(24px, 3vw, 30px);
  font-weight: 400;
  color: var(--ed-ink);
  margin-bottom: 22px;
  padding-top: 34px;
  margin-top: 54px;
  border-top: 0.5px solid var(--ed-line);
}

/* Content cards */
.ed-card {
  background: var(--ed-surface);
  border: 0.5px solid var(--ed-line);
  border-radius: 0;
  padding: 26px 28px;
  margin-bottom: 20px;
}

.ed-card-title {
  font-family: 'Playfair Display', serif;
  font-size: 18px;
  font-weight: 400;
  color: var(--ed-ink);
  margin-bottom: 16px;
}

/* Grid layouts */
.ed-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 18px;
  margin-bottom: 20px;
}

.ed-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.ed-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  border: 0.5px solid var(--ed-line);
  margin-bottom: 20px;
}

.ed-grid-4-cell {
  padding: 18px 16px;
  border-right: 0.5px solid var(--ed-line);
}
.ed-grid-4-cell:last-child { border-right: none; }
.ed-grid-4-cell p {
  margin: 0;
  font-size: 13px;
  color: var(--ed-body);
  line-height: 1.68;
  font-weight: 300;
}

.ed-grid-4-title {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-muted);
  padding-bottom: 9px;
  margin-bottom: 11px;
  border-bottom: 0.5px solid var(--ed-soft-line);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-cell {
  background: var(--ed-cell);
  border: 0.5px solid var(--ed-line);
  border-radius: 0;
  padding: 18px 20px;
}

.ed-cell-title {
  display: inline-flex;
  align-items: center;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ed-blue);
  font-weight: 400;
  margin-bottom: 12px;
  background: var(--ed-blue-soft);
  padding: 4px 10px;
  border-radius: 999px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-cell p {
  font-size: 13px;
  color: var(--ed-body);
  line-height: 1.68;
  font-weight: 300;
  margin: 0;
}

/* Red flags */
.ed-redflags-label {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-rose);
  margin-bottom: 9px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-redflags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 16px;
}

.ed-red-pill {
  font-size: 11px;
  background: var(--ed-rose-soft);
  color: var(--ed-rose);
  padding: 4px 10px;
  border-radius: 0;
  font-weight: 300;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

/* Pearl callouts */
.ed-pearl {
  background: var(--ed-gold-soft);
  padding: 16px 20px;
  border-radius: 0;
  margin-bottom: 16px;
}

.ed-pearl-label {
  font-size: 8px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-gold);
  margin-bottom: 7px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-pearl p {
  font-size: 13px;
  color: var(--ed-gold);
  line-height: 1.68;
  font-weight: 300;
  margin: 0;
}

/* Info callout (blue tinted) */
.ed-info {
  background: var(--ed-blue-soft);
  padding: 16px 20px;
  border-radius: 0;
  margin-bottom: 16px;
}

.ed-info-label {
  font-size: 8px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-blue);
  margin-bottom: 7px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.ed-info p, .ed-info li {
  font-size: 13px;
  color: var(--state-info-text);
  line-height: 1.68;
  font-weight: 300;
  margin: 0;
}

/* Numbered/lettered step marker */
.ed-step-row {
  display: grid;
  grid-template-columns: 80px 1fr;
  border-top: 0.5px solid var(--ed-line);
  padding-top: 28px;
  margin-bottom: 36px;
}

.ed-step-sidebar {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-right: 20px;
  border-right: 0.5px solid var(--ed-line);
  padding-top: 4px;
}

.ed-step-numeral {
  font-family: 'Playfair Display', serif;
  font-size: 60px;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  color: #CBD9E7;
  margin-bottom: 8px;
}

.ed-step-content {
  padding-left: 28px;
}

.ed-step-heading {
  font-family: 'Playfair Display', serif;
  font-size: 22px;
  font-weight: 400;
  color: var(--ed-ink);
  margin-bottom: 4px;
}

.ed-step-sub {
  font-size: 12px;
  font-style: italic;
  color: var(--ed-muted);
  margin-bottom: 18px;
}

/* Lists */
.ed-list {
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
}

.ed-list li {
  font-size: 13px;
  color: var(--ed-body);
  line-height: 1.68;
  padding: 4px 0 4px 14px;
  position: relative;
  font-weight: 300;
  border-bottom: 0.5px solid var(--ed-soft-line);
}
.ed-list li:last-child { border-bottom: none; }
.ed-list li::before {
  content: '–';
  position: absolute;
  left: 0;
  color: #C7BFB4;
}

/* Mono code / formula */
.ed-mono {
  font-family: 'Courier New', monospace;
  font-size: 13px;
  background: var(--surface-sunken);
  padding: 10px 14px;
  border-radius: 0;
  margin-bottom: 12px;
  color: var(--ed-gold);
  line-height: 1.5;
}

/* Table */
.ed-table {
  width: 100%;
  border-collapse: collapse;
  border: 0.5px solid var(--ed-line);
  margin-bottom: 20px;
  font-size: 13px;
}
.ed-table th {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ed-muted);
  font-weight: 400;
  padding: 11px 14px;
  border-bottom: 0.5px solid var(--ed-line);
  border-right: 0.5px solid var(--ed-soft-line);
  text-align: left;
  background: var(--surface-sunken);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
.ed-table th:last-child { border-right: none; }
.ed-table td {
  padding: 10px 14px;
  font-size: 12px;
  color: var(--ed-body);
  border-bottom: 0.5px solid var(--ed-soft-line);
  border-right: 0.5px solid var(--ed-soft-line);
  font-weight: 300;
}
.ed-table td:last-child { border-right: none; }
.ed-table tr:last-child td { border-bottom: none; }
.ed-table td:first-child { font-weight: 400; color: var(--ed-ink); }

/* Tags / badges */
.ed-tag {
  display: inline-block;
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding: 3px 10px;
  border-radius: 2px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 400;
}
.ed-tag-free { background: var(--state-correct-surface); color: var(--state-correct-text); }
.ed-tag-premium { background: var(--topic-anatomy-surface); color: var(--topic-anatomy-text); }

/* Tabs (for interactive pages) */
.ed-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 24px;
  border-bottom: 0.5px solid var(--hairline-firm);
  padding-bottom: 16px;
}

.ed-tab {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 6px 14px;
  border-radius: 2px;
  border: 0.5px solid transparent;
  cursor: pointer;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  transition: all 0.15s;
}

.ed-tab-active {
  background: var(--ed-ink);
  color: white;
  border-color: var(--ed-ink);
}
.ed-tab-inactive {
  background: white;
  color: var(--ed-body);
  border-color: var(--ed-line);
}
.ed-tab-inactive:hover { border-color: var(--ed-blue); color: var(--ed-blue); }

/* Quiz / interactive */
.ed-quiz-option {
  width: 100%;
  text-align: left;
  padding: 12px 16px;
  border: 0.5px solid var(--hairline-firm);
  border-radius: 2px;
  font-size: 13px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 300;
  cursor: pointer;
  margin-bottom: 6px;
  background: white;
  color: var(--ed-ink);
  transition: all 0.15s;
}
.ed-quiz-option:hover:not(:disabled) { border-color: var(--ed-blue); background: var(--ed-paper); }
.ed-quiz-correct { background: var(--state-correct-surface) !important; border-color: var(--state-correct-border) !important; color: var(--state-correct-text) !important; }
.ed-quiz-wrong { background: var(--red-50) !important; border-color: var(--red-600) !important; color: var(--red-600) !important; }

/* Responsive */
@media (max-width: 640px) {
  .ed-wrap { padding: 28px 20px 80px; }
  .ed-headline { font-size: 34px; }
  .ed-standfirst { font-size: 16px; }
  .ed-meta { align-items: flex-start; }
  .ed-grid-2 { grid-template-columns: 1fr; }
  .ed-grid-3 { grid-template-columns: 1fr; }
  .ed-grid-4 { grid-template-columns: repeat(2, 1fr); }
  .ed-step-row { grid-template-columns: 60px 1fr; }
  .ed-step-numeral { font-size: 44px; }
}

/* Semantic badges for editorial pages */
.ed-badge {
  display: inline-block;
  font-size: 9px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 2px;
}
.ed-badge-blue   { background: var(--blue-50); color: var(--blue-800); }
.ed-badge-teal   { background: var(--teal-50); color: var(--teal-800); }
.ed-badge-coral  { background: var(--coral-50); color: var(--coral-800); }
.ed-badge-purple { background: var(--purple-50); color: var(--purple-800); }
.ed-badge-amber  { background: var(--amber-50); color: var(--amber-800); }
.ed-badge-red    { background: var(--red-50); color: var(--red-600); }
.ed-badge-gray   { background: var(--surface-sunken); color: var(--gray-800); }
`;
