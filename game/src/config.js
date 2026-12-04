// Every tuning number and colour in one place. The board is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Rounds in one game: two warm-ups, two middles, one hard case. */
export const ROUNDS_PER_GAME = 5;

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

export const PALETTE = {
  backdrop: '#171a26',
  board: '#20242f',
  boardEdge: '#2e3345',
  paper: '#f3ead3',
  paperEdge: '#d9cba6',
  ink: '#22242e',
  inkSoft: '#4a4d5c',
  gold: '#d9a441',
  goldSoft: '#f0c979',
  red: '#d0523f',
  teal: '#3f8f7b',
  text: '#eef1f5',
  muted: '#8a8fa3',
};

export const FONT_DISPLAY = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
export const FONT_BODY = "system-ui, -apple-system, 'Segoe UI', sans-serif";

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-thief.best';
