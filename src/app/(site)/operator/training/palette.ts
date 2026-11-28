/**
 * The Training dashboard's colours.
 *
 * The ground is the approved design untouched: cream page, hairline rules, sharp
 * corners, near-black ink for type. What sits on top of it is coloured, and the
 * three accents each mean one thing rather than being decoration:
 *
 *   violet  you, now — the primary series and the figure that leads a panel
 *   pink    the other side — a peer, a previous period, a second series
 *   blue    the target — a plan line, a goal, the thing being measured against
 *
 * Green, amber and rose stay semantic on top of that — good, needs attention,
 * falling — so a colour never has to be read twice.
 *
 * Every value is a CSS variable defined in `training.css`, once for the light
 * theme and once for the dark one, so the whole page changes theme in one place.
 * Components keep importing these names; nothing should parse them as hex.
 */

const v = (name: string) => `var(--tr-${name})`;

/* Ground */
export const PAPER = v('paper');
export const SIDEBAR = v('sidebar');
export const CARD = v('card');
/** The soft panel tint behind the radar and a selected row. */
export const TINT = v('tint');
/** An active nav row, lifted out of the sidebar on the faintest violet. */
export const LILAC_HAZE = v('lilac-haze');

/* Type */
export const INK = v('ink');
export const SOFT = v('soft');
export const MUTED = v('muted');
/** Text set on a filled accent or ink surface: a solid button, an active tab. */
export const ON_ACCENT = v('on-accent');

/* The primary series — you, now. */
export const PLUM = v('plum');
export const PLUM_SOFT = v('plum-soft');
/** A third violet between the two, for a series that sits beside the primary. */
export const PLUM_MID = v('plum-mid');
export const PLUM_FILL = v('plum-fill');
export const PLUM_FILL_FAINT = v('plum-fill-faint');

/** The second series — the other person, a previous period, a shortfall. */
export const PINK = v('pink');
export const PINK_DEEP = v('pink-deep');
export const PINK_SOFT = v('pink-soft');
export const PINK_LINE = v('pink-line');
export const PINK_FILL = v('pink-fill');
/** The operator's initial in the sidebar. */
export const AVATAR = v('avatar');

/** The target — a plan line, a goal, the level being measured against. */
export const BLUE = v('blue');
export const BLUE_SOFT = v('blue-soft');
export const BLUE_LINE = v('blue-line');
export const BLUE_FILL = v('blue-fill');

/* Chart furniture, tinted to the ground rather than left warm grey */
export const TRACK = v('track');
export const TRACK_PREV = v('track-prev');
export const SPARK = v('spark');
/** The zero line under a diverging bar chart. */
export const ZERO_LINE = v('zero-line');
export const RULE = `0.5px solid ${v('rule')}`;
export const RULE_SOFT = `0.5px solid ${v('rule-soft')}`;

/* Semantic */
export const GREEN = v('green');
export const AMBER = v('amber');
export const ROSE = v('rose');

/** The activity heatmap ramp, palest to darkest — cream through to deep violet. */
export const HEAT = [v('heat-0'), v('heat-1'), v('heat-2'), v('heat-3'), v('heat-4')];

/** Insight tag colours, as the design set them. */
export const TAG_GOOD = v('tag-good');
export const TAG_WATCH = v('tag-watch');
export const TAG_INFO = BLUE;

/**
 * Sharp corners, kept as tokens.
 *
 * The design has no rounding anywhere: it separates things with hairlines and
 * space rather than with soft edges. These stay as named values so the choice is
 * visible and reversible in one place instead of being scattered through the
 * markup as literals.
 */
export const RADIUS = {
  card: '0px',
  panel: '0px',
  pill: '0px',
  control: '0px',
  cell: '0px',
} as const;

/** Subject labels are set in their own colour, not filled. */
export const TAGS: Record<string, { bg: string; fg: string }> = {
  plum: { bg: 'transparent', fg: PLUM },
  pink: { bg: 'transparent', fg: PINK_DEEP },
  blue: { bg: 'transparent', fg: BLUE },
  green: { bg: 'transparent', fg: GREEN },
  amber: { bg: 'transparent', fg: AMBER },
  grey: { bg: 'transparent', fg: MUTED },
};
