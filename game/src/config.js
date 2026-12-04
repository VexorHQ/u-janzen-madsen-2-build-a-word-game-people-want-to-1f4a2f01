// Every tuning number and colour in one place. The board is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Skin: NEON HEIST — deep violet night, aurora gradients,
// vivid amber reveals, no paper, no serif.

export const FIELD = { width: 1280, height: 720 };

/** Rounds in one game: two warm-ups, two middles, one hard case, two double-letter cases. */
export const ROUNDS_PER_GAME = 7;

/** Strikes before the thief escapes with a round's letter. */
export const STRIKES_PER_ROUND = 3;

/** Hints allowed in one round; each one reveals a whole word. */
export const HINTS_PER_ROUND = 2;

/** Points for each blank a correct letter fills. */
export const POINTS_PER_BLANK = 50;

/** Bonus for closing a round, per strike still unused. */
export const BONUS_PER_STRIKE_LEFT = 100;

/** Points a hint costs. */
export const HINT_COST = 50;

/** Clean solves in a row. A case solved with no strikes grows the streak; a
 * streak of 2 or more pays +100 per streak step on top of the case bonus. */
export const STREAK_BONUS_PER_STEP = 100;

/** Rounds solved to catch the thief at the end of the game. */
export const ROUNDS_TO_WIN = 4;

export const PALETTE = {
  backdrop: '#0a0618',
  board: '#171033',
  boardEdge: 'rgba(167, 139, 250, 0.28)',
  violet: '#7c3aed',
  cyan: '#22d3ee',
  magenta: '#f472b6',
  lime: '#a3e635',
  amber: '#fbbf24',
  orange: '#f97316',
  green: '#34d399',
  red: '#ef4444',
  text: '#f4f6ff',
  muted: '#a5a3c7',
};

export const FONT_DISPLAY = "system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_BODY = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-thief.best';

/** Where the sound setting is kept between visits (this browser only). */
export const MUTED_KEY = 'letter-thief.muted';
