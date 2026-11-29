export const CSS = `

.qb-page *, .qb-page *::before, .qb-page *::after { box-sizing: border-box; }

.qb-page {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: linear-gradient(180deg, var(--surface-page) 0%, var(--surface-sunken) 18%, var(--surface-page) 42%, var(--surface-page) 100%);
  color: var(--ink-mid);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.qb-main {
  flex: 1;
  max-width: 1180px;
  margin: 0 auto;
  width: 100%;
  padding: 72px 48px 96px;
  position: relative;
}
.qb-main::before {
  content: '';
  position: absolute;
  top: 24px;
  left: -140px;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(255,223,181,0.28) 0%, rgba(255,223,181,0) 72%);
  pointer-events: none;
}

.qb-breadcrumb {
  font-size: 11px;
  color: var(--charcoal-light);
  margin-bottom: 28px;
  display: flex;
  align-items: center;
  gap: 6px;
  letter-spacing: 0.02em;
}
.qb-breadcrumb a { color: var(--charcoal-light); text-decoration: none; transition: color 0.1s; }
.qb-breadcrumb a:hover { color: var(--ink-mid); }

.qb-kicker {
  font-size: 10px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 14px;
}

.qb-headline {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(2.4rem, 5vw, 3.6rem);
  font-weight: 400;
  line-height: 1.04;
  color: var(--ink-strong);
  letter-spacing: -0.01em;
  margin-bottom: 16px;
  max-width: 20ch;
}

.qb-standfirst {
  font-size: 15px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.7;
  max-width: 560px;
}

.qb-hero {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 36px;
  align-items: end;
  border: 0.5px solid var(--hairline-firm);
  background: linear-gradient(180deg, color-mix(in srgb, var(--surface-raised) 98%, transparent) 0%, color-mix(in srgb, var(--surface-sunken) 96%, transparent) 100%);
  box-shadow: none;
  padding: 34px 36px 32px;
  margin-bottom: 36px;
  border-radius: var(--radius-box);
}
.qb-hero::before {
  content: '';
  position: absolute;
  left: -40px;
  top: -70px;
  width: 210px;
  height: 210px;
  background: radial-gradient(circle, rgba(239,203,182,0.38) 0%, rgba(239,203,182,0) 72%);
  pointer-events: none;
}
.qb-hero::after {
  content: '';
  position: absolute;
  right: -60px;
  bottom: -90px;
  width: 250px;
  height: 250px;
  background: radial-gradient(circle, rgba(223,212,157,0.26) 0%, rgba(223,212,157,0) 72%);
  pointer-events: none;
}
.qb-hero > * {
  position: relative;
  z-index: 1;
}

.qb-hero-copy {
  min-width: 0;
}

.qb-hero-points {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}

.qb-hero-point {
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-soft);
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  border: 0.5px solid var(--hairline-firm);
  padding: 7px 11px;
  border-radius: var(--radius-box);
}

.qb-hero-note {
  border: 0.5px solid var(--hairline-firm);
  background: color-mix(in srgb, var(--surface-raised) 78%, transparent);
  padding: 18px 20px;
  border-radius: var(--radius-box);
}

.qb-hero-note-kicker {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 10px;
  display: block;
}

.qb-hero-note-title {
  font-family: 'Playfair Display', serif;
  font-size: 19px;
  line-height: 1.15;
  color: var(--ink-strong);
  margin-bottom: 8px;
}

.qb-hero-note-desc {
  font-size: 12px;
  font-weight: 300;
  line-height: 1.7;
  color: var(--ink-soft);
}

/* Top bar */
.qb-top-bar {
  display: grid;
  grid-template-columns: 1fr 260px;
  gap: 40px;
  margin-bottom: 48px;
  align-items: start;
}

.qb-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 0;
}

.qb-btn-primary {
  font-size: 9px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  background: var(--action-bg);
  color: var(--action-text);
  border: 0.5px solid #1A1815;
  padding: 10px 20px;
  cursor: pointer;
  font-family: inherit;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: var(--radius-box);
}
.qb-btn-primary:hover { background: #2C2A27; }

.qb-btn-secondary {
  font-size: 9px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  background: transparent;
  color: var(--ink-strong);
  border: 0.5px solid var(--hairline-firm);
  padding: 10px 20px;
  cursor: pointer;
  font-family: inherit;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: var(--radius-box);
}
.qb-btn-secondary:hover { background: var(--surface-sunken); }

/* Stats panel */
.qb-stats {
  border: 0.5px solid var(--hairline-firm);
  padding: 22px 24px;
  border-radius: var(--radius-box);
}
.qb-stats-kicker {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 14px;
  display: block;
}
.qb-stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5px;
  background: rgba(0,0,0,0.08);
  margin-bottom: 14px;
}
.qb-stat-cell {
  background: var(--surface-page);
  padding: 14px 16px;
}
.qb-stat-label {
  font-size: 9px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 6px;
  display: block;
}
.qb-stat-num {
  font-family: 'Playfair Display', serif;
  font-size: 28px;
  font-style: italic;
  font-weight: 400;
  color: var(--ink-strong);
  line-height: 1;
  display: block;
}
.qb-stats-desc {
  font-size: 12px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.6;
}

/* Starter prompts (empty state sidebar) */
.qb-prompt-list { display: flex; flex-direction: column; gap: 0.5px; background: rgba(0,0,0,0.08); }
.qb-prompt-card { background: var(--surface-page); padding: 14px 16px; }
.qb-prompt-card-eyebrow {
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 6px;
  display: block;
}
.qb-prompt-card-title {
  font-family: 'Playfair Display', serif;
  font-size: 14px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 4px;
}
.qb-prompt-card-desc {
  font-size: 11px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.55;
}

/* Filter shelf */
.qb-shelf {
  position: relative;
  overflow: hidden;
  border: 0.5px solid var(--hairline-firm);
  background: linear-gradient(180deg, color-mix(in srgb, var(--surface-raised) 96%, transparent) 0%, color-mix(in srgb, var(--surface-sunken) 96%, transparent) 100%);
  box-shadow: none;
  padding: 24px 26px 22px;
  margin-bottom: 36px;
  border-radius: var(--radius-box);
}
.qb-shelf::before {
  content: '';
  position: absolute;
  right: -70px;
  bottom: -90px;
  width: 220px;
  height: 220px;
  background: radial-gradient(circle, rgba(239,203,182,0.42) 0%, rgba(239,203,182,0) 72%);
  pointer-events: none;
}
.qb-shelf > * {
  position: relative;
  z-index: 1;
}

.qb-shelf-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 18px;
}
.qb-shelf-kicker {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 8px;
  display: block;
}
.qb-shelf-title {
  font-family: 'Playfair Display', serif;
  font-size: 24px;
  font-weight: 400;
  color: var(--ink-strong);
  line-height: 1.1;
}

.qb-shelf-search-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.qb-search-wrap {
  position: relative;
  flex: 1;
}
.qb-search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 13px;
  height: 13px;
  color: var(--charcoal-light);
  pointer-events: none;
}
.qb-search {
  width: 100%;
  border: 0.5px solid var(--hairline-firm);
  background: var(--surface-raised);
  padding: 8px 12px 8px 30px;
  font-size: 12px;
  font-weight: 300;
  color: var(--ink-mid);
  outline: none;
  font-family: inherit;
  border-radius: var(--radius-box);
  -webkit-appearance: none;
}
.qb-search:focus { border-color: var(--border-strong); }
.qb-search::placeholder { color: var(--charcoal-light); }

.qb-select {
  border: 0.5px solid var(--hairline-firm);
  background: var(--surface-raised);
  padding: 8px 12px;
  font-size: 11px;
  font-weight: 300;
  color: var(--ink-mid);
  outline: none;
  font-family: inherit;
  border-radius: var(--radius-box);
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  cursor: pointer;
}
.qb-select:focus { border-color: var(--border-strong); }

.qb-filter-meta {
  font-size: 11px;
  color: var(--charcoal-light);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}

.qb-shelf-groups {
  display: grid;
  gap: 16px;
}

.qb-filter-group {
  display: grid;
  gap: 8px;
}

.qb-filter-label {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--charcoal-light);
}

.qb-filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.qb-filter-pills-scroll {
  overflow-x: auto;
  flex-wrap: nowrap;
  padding-bottom: 2px;
  scrollbar-width: none;
}
.qb-filter-pills-scroll::-webkit-scrollbar { display: none; }

.qb-filter-pill {
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 0.5px solid var(--hairline-firm);
  padding: 8px 12px;
  cursor: pointer;
  background: color-mix(in srgb, var(--surface-raised) 78%, transparent);
  color: var(--ink-soft);
  font-family: inherit;
  white-space: nowrap;
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
  border-radius: var(--radius-box);
}
.qb-filter-pill:hover {
  transform: translateY(-1px);
  border-color: var(--border-strong);
  background: var(--surface-raised);
}
.qb-filter-pill.active {
  background: var(--action-bg);
  color: var(--action-text);
  border-color: #1A1815;
  box-shadow: none;
}

.qb-active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 0.5px solid var(--hairline-soft);
}

.qb-active-filter {
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-soft);
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  border: 0.5px solid var(--hairline-firm);
  padding: 5px 9px;
  white-space: nowrap;
  border-radius: var(--radius-box);
}

.qb-clear-btn {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 0.5px solid var(--hairline-firm);
  padding: 8px 14px;
  cursor: pointer;
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  font-family: inherit;
  color: var(--ink-soft);
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: var(--radius-box);
}
.qb-clear-btn:hover { background: var(--surface-raised); border-color: var(--border-strong); }

/* Question list */
.qb-q-list {
  display: grid;
  gap: 16px;
  margin-bottom: 60px;
}

.qb-q-row {
  display: block;
  position: relative;
  overflow: hidden;
  padding: 26px 28px 24px;
  border: 0.5px solid var(--hairline-firm);
  text-decoration: none;
  background: linear-gradient(180deg, color-mix(in srgb, var(--surface-raised) 98%, transparent) 0%, color-mix(in srgb, var(--surface-page) 100%, transparent) 100%);
  box-shadow: none;
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
  border-radius: var(--radius-box);
}
.qb-q-row::before {
  content: '';
  position: absolute;
  left: 0;
  top: 18px;
  bottom: 18px;
  width: 4px;
}
.qb-q-row::after {
  content: '';
  position: absolute;
  right: -48px;
  bottom: -80px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(255,223,181,0.22) 0%, rgba(255,223,181,0) 72%);
  pointer-events: none;
}
.qb-q-row.answered {
  border-color: rgba(15,110,86,0.14);
}
.qb-q-row.answered::before {
  background: linear-gradient(180deg, var(--teal-600) 0%, rgba(15,110,86,0.3) 100%);
}
.qb-q-row.open {
  border-color: rgba(200,112,10,0.18);
}
.qb-q-row.open::before {
  background: linear-gradient(180deg, #C8700A 0%, rgba(200,112,10,0.26) 100%);
}
.qb-q-row:hover {
  transform: translateY(-3px);
  box-shadow: none;
}

.qb-q-row-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.qb-q-row-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.qb-q-status {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding: 5px 10px;
  display: inline-block;
  border-radius: 999px;
}
.qb-q-status.answered { background: var(--topic-skills-surface); color: var(--teal-600); }
.qb-q-status.open { background: var(--topic-anatomy-surface); color: var(--coral-600); }

.qb-q-state-note {
  font-size: 12px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.5;
}

.qb-q-open-link {
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-strong);
  white-space: nowrap;
  flex-shrink: 0;
  border: 0.5px solid var(--hairline-firm);
  background: color-mix(in srgb, var(--surface-raised) 80%, transparent);
  padding: 8px 11px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: var(--radius-box);
}
.qb-q-open-arrow {
  display: inline-block;
  transition: transform 0.12s ease;
}
.qb-q-row:hover .qb-q-open-arrow { transform: translate(2px, -2px); }

.qb-q-row-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 22px;
  align-items: start;
  margin-bottom: 18px;
}
.qb-q-row-copy {
  min-width: 0;
}

.qb-q-title {
  font-family: 'Playfair Display', Georgia, serif;
  font-size: clamp(1.35rem, 2.3vw, 1.75rem);
  font-weight: 400;
  color: var(--ink-strong);
  line-height: 1.08;
  margin-bottom: 10px;
  max-width: 24ch;
}

.qb-q-preview {
  font-size: 13px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.75;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 64ch;
}

.qb-q-row-footer {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.qb-q-row-context {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.qb-q-context-label {
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--charcoal-light);
}

.qb-q-user {
  font-size: 11px;
  color: var(--ink-strong);
  letter-spacing: 0.01em;
}
.qb-q-time {
  font-size: 11px;
  color: var(--charcoal-light);
}

.qb-q-meta-sep {
  width: 4px;
  height: 4px;
  background: rgba(90,87,80,0.5);
  border-radius: 999px;
}

.qb-q-row-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.qb-q-tag {
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 0.5px solid var(--hairline-firm);
  background: color-mix(in srgb, var(--surface-raised) 82%, transparent);
  padding: 6px 10px;
  color: var(--ink-soft);
  border-radius: var(--radius-box);
}
.qb-q-tag-more { color: var(--charcoal-light); }

/* Image attachment in list */
.qb-q-image {
  margin: 0;
  border: 0.5px solid var(--hairline-soft);
  background: var(--surface-raised);
  display: inline-block;
  overflow: hidden;
  padding: 6px;
  width: 220px;
  max-width: 100%;
  border-radius: var(--radius-box);
}

/* Empty / no-matches states */
.qb-empty {
  border: 0.5px solid var(--hairline-firm);
  padding: 36px 40px;
  margin-bottom: 60px;
  border-radius: var(--radius-box);
}
.qb-empty-kicker {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 12px;
  display: block;
}
.qb-empty-title {
  font-family: 'Playfair Display', serif;
  font-size: 24px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 10px;
}
.qb-empty-desc {
  font-size: 13px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.7;
  max-width: 520px;
  margin-bottom: 20px;
}
.qb-empty-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5px;
  background: rgba(0,0,0,0.08);
  margin-top: 24px;
}
.qb-empty-card {
  background: var(--surface-page);
  padding: 18px 20px;
}
.qb-empty-card-eye {
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 8px;
  display: block;
}
.qb-empty-card-title {
  font-family: 'Playfair Display', serif;
  font-size: 15px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 6px;
}
.qb-empty-card-desc {
  font-size: 12px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.55;
}

/* Ask modal */
.qb-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26,24,21,0.5);
  backdrop-filter: blur(2px);
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.qb-modal {
  background: linear-gradient(180deg, color-mix(in srgb, var(--surface-page) 100%, transparent) 0%, color-mix(in srgb, var(--surface-sunken) 96%, transparent) 100%);
  border: 0.5px solid var(--hairline-firm);
  box-shadow: 0 40px 90px rgba(26,24,21,0.2);
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  overflow-y: auto;
  overflow-x: hidden;
  border-radius: var(--radius-box);
}

.qb-modal-header {
  position: relative;
  overflow: hidden;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  border-bottom: 0.5px solid var(--hairline-firm);
  background: linear-gradient(180deg, color-mix(in srgb, var(--surface-raised) 78%, transparent) 0%, color-mix(in srgb, var(--surface-sunken) 24%, transparent) 100%);
  padding: 28px 32px 24px;
}
.qb-modal-header::after {
  content: '';
  position: absolute;
  right: -70px;
  top: -72px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(239,203,182,0.38) 0%, rgba(239,203,182,0) 72%);
  pointer-events: none;
}
.qb-modal-meta { flex: 1; min-width: 0; }
.qb-modal-kicker {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 10px;
  display: block;
}
.qb-modal-title {
  font-family: 'Playfair Display', serif;
  font-size: 26px;
  font-weight: 400;
  color: var(--ink-strong);
  margin-bottom: 8px;
  line-height: 1.1;
}
.qb-modal-desc {
  font-size: 13px;
  font-weight: 300;
  color: var(--ink-soft);
  line-height: 1.65;
  max-width: 44ch;
}
.qb-modal-close {
  border: 0.5px solid var(--hairline-firm);
  padding: 7px;
  cursor: pointer;
  background: var(--surface-raised);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-box);
}
.qb-modal-close:hover { background: var(--surface-sunken); }
.qb-modal-close svg { width: 14px; height: 14px; color: var(--ink-strong); }

.qb-modal-body {
  padding: 28px 32px;
  background: color-mix(in srgb, var(--surface-raised) 58%, transparent);
}

.qb-form-group { margin-bottom: 22px; }
.qb-form-label {
  font-size: 9px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--charcoal-light);
  margin-bottom: 8px;
  display: block;
}
.qb-form-input {
  width: 100%;
  border: 0.5px solid var(--hairline-firm);
  background: var(--surface-raised);
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 300;
  color: var(--ink-mid);
  outline: none;
  font-family: inherit;
  border-radius: var(--radius-box);
  -webkit-appearance: none;
}
.qb-form-input:focus { border-color: var(--border-strong); }
.qb-form-input::placeholder { color: var(--charcoal-light); }

.qb-form-textarea {
  width: 100%;
  border: 0.5px solid var(--hairline-firm);
  background: var(--surface-raised);
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 300;
  color: var(--ink-mid);
  outline: none;
  font-family: inherit;
  border-radius: var(--radius-box);
  resize: none;
  -webkit-appearance: none;
}
.qb-form-textarea:focus { border-color: var(--border-strong); }
.qb-form-textarea::placeholder { color: var(--charcoal-light); }

.qb-form-hint {
  font-size: 11px;
  color: var(--charcoal-light);
  margin-top: 6px;
  display: block;
}

.qb-search:focus-visible,
.qb-select:focus-visible,
.qb-clear-btn:focus-visible,
.qb-modal-close:focus-visible,
.qb-form-input:focus-visible,
.qb-form-textarea:focus-visible,
.qb-form-tag-btn:focus-visible,
.qb-upload-btn:focus-visible,
.qb-img-remove:focus-visible,
.qb-form-submit:focus-visible {
  outline: 3px solid var(--peach-warm);
  outline-offset: 3px;
}

.qb-form-tags { display: flex; flex-wrap: wrap; gap: 5px; }
.qb-form-tag-btn {
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  border: 0.5px solid var(--hairline-firm);
  padding: 5px 12px;
  cursor: pointer;
  font-family: inherit;
  background: transparent;
  color: var(--ink-soft);
  transition: all 0.1s;
  border-radius: var(--radius-box);
}
.qb-form-tag-btn:hover { background: var(--surface-sunken); }
.qb-form-tag-btn.active { background: var(--action-bg); color: var(--action-text); border-color: #1A1815; }

.qb-upload-btn {
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  border: 0.5px dashed var(--hairline-firm);
  padding: 9px 18px;
  cursor: pointer;
  font-family: inherit;
  background: transparent;
  color: var(--ink-soft);
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.qb-upload-btn:hover { border-color: var(--border-strong); background: var(--surface-sunken); }
.qb-upload-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.qb-upload-btn svg { width: 13px; height: 13px; }

.qb-img-preview {
  position: relative;
  display: inline-block;
  border: 0.5px solid var(--hairline-firm);
  padding: 4px;
  border-radius: var(--radius-box);
}
.qb-img-remove {
  position: absolute;
  top: 8px;
  right: 8px;
  background: var(--surface-raised);
  border: 0.5px solid var(--hairline-firm);
  padding: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-box);
}
.qb-img-remove svg { width: 12px; height: 12px; }

.qb-form-submit {
  font-size: 9px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  background: var(--action-bg);
  color: var(--action-text);
  border: none;
  padding: 10px 22px;
  cursor: pointer;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.qb-form-submit:hover { background: #2C2A27; }
.qb-form-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.qb-form-submit svg { width: 13px; height: 13px; }

/* Responsive */
@media (max-width: 900px) {
  .qb-hero { grid-template-columns: 1fr; }
  .qb-top-bar { grid-template-columns: 1fr; }
  .qb-empty-grid { grid-template-columns: 1fr; }
  .qb-shelf-header,
  .qb-shelf-search-row,
  .qb-q-row-top,
  .qb-q-row-footer {
    flex-direction: column;
    align-items: flex-start;
  }
  .qb-q-row-content { grid-template-columns: 1fr; }
  .qb-q-row-tags { justify-content: flex-start; }
  .qb-q-image { width: min(100%, 260px); }
}
@media (max-width: 768px) {
  .qb-main { padding: 48px 20px 64px; }
  .qb-hero { padding: 26px 20px 22px; }
  .qb-hero-note { padding: 16px 18px; }
  .qb-shelf { padding: 20px 18px; }
  .qb-shelf-title { font-size: 20px; }
  .qb-modal { margin: 0; }
  .qb-modal-header { padding: 20px; }
  .qb-modal-body { padding: 20px; }
  .qb-filter-pill { padding: 7px 10px; }
  .qb-q-row { padding: 20px 18px; }
  .qb-q-open-link { width: 100%; justify-content: space-between; }
}
`;
