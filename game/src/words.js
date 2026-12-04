// The case files: every set is one or two stolen letters and the words they
// were taken from. Each set was checked by hand and by script: exactly the
// target letter(s) fill every blank to make real English words, so no case has
// two answers (single sets: check_sets.py; double sets: check_double.py).
// Tier 1 is the warm-up (common letters, 3 words), tier 2 the middle
// (4 words), tier 3 the hard cases (5 words, rare letters, heavy blanks),
// tier 3x the double cases: TWO letters were stolen, both from every word,
// and the player must find both before the case closes.

export const WORD_SETS = {
  tier1: [
    { targets: ["A"], words: ["SAND", "BATH", "CAP"] },
    { targets: ["E"], words: ["GREEN", "SLEEP", "STREET"] },
    { targets: ["O"], words: ["MOON", "BOOK", "COOK"] },
    { targets: ["I"], words: ["PIG", "KID", "LID"] },
    { targets: ["T"], words: ["TEA", "TOE", "TWO"] },
    { targets: ["S"], words: ["PASS", "MESS", "KISS"] },
    { targets: ["R"], words: ["AIR", "OAR", "EAR"] },
    { targets: ["N"], words: ["BAND", "BEND", "BIND"] },
    { targets: ["L"], words: ["LION", "LAMP", "LAKE"] },
    { targets: ["U"], words: ["GLUE", "TRUE", "BLUE"] },
  ],
  tier2: [
    { targets: ["R"], words: ["READ", "RIDE", "RUDE", "ROAD"] },
    { targets: ["P"], words: ["PLAY", "PRAY", "PREY", "PLOY"] },
    { targets: ["M"], words: ["MEND", "MIND", "MOLD", "MILD"] },
    { targets: ["H"], words: ["HARD", "HEARD", "HOARD", "HERD"] },
    { targets: ["G"], words: ["GOLD", "GONE", "GUM", "GIFT"] },
    { targets: ["B"], words: ["BAND", "BEND", "BIND", "BOND"] },
    { targets: ["F"], words: ["FIND", "FOND", "FUND", "FEED"] },
    { targets: ["K"], words: ["BACK", "BEAK", "BOOK", "BARK"] },
    { targets: ["W"], words: ["AWAY", "AWAKE", "AWARD", "AWOKE"] },
    { targets: ["V"], words: ["LOVE", "LIVE", "LAVA", "LEVY"] },
  ],
  tier3: [
    { targets: ["J"], words: ["JAM", "JUMP", "JOY", "JAZZ", "JELLY"] },
    { targets: ["X"], words: ["NEXT", "TEXT", "TAX", "SEX", "MIX"] },
    { targets: ["Y"], words: ["GYM", "MYTH", "LYRIC", "SYNC", "RHYTHM"] },
    { targets: ["V"], words: ["VIVID", "RIVER", "OVEN", "VOWEL", "NAVY"] },
    { targets: ["K"], words: ["KAYAK", "KIOSK", "KHAKI", "KUDOS", "KINK"] },
    { targets: ["Z"], words: ["ZEBRA", "ZOO", "ZONE", "ZERO", "ZINC"] },
    { targets: ["E"], words: ["SEVEN", "ELEVEN", "NEVER", "LEVEL", "BEEN"] },
    { targets: ["A"], words: ["BANANA", "PAPAYA", "ALASKA", "CARAMEL", "JAGUAR"] },
    { targets: ["O"], words: ["VOODOO", "BOOK", "LOOK", "MOON", "ZOOM"] },
    { targets: ["T"], words: ["BUTTER", "BETTER", "BITTER", "BATTER", "BOTTLE"] },
  ],
  tier3x: [
    { targets: ["A", "E"], words: ["BAKE", "CAKE", "LAKE", "FAKE", "MAKE"] },
    { targets: ["A", "R"], words: ["BARN", "CARD", "HARD", "YARD"] },
    { targets: ["E", "A"], words: ["BEAR", "DEAR", "FEAR", "GEAR"] },
    { targets: ["O", "U"], words: ["COUP", "SOUP", "FOUR", "TOUR"] },
    { targets: ["U", "E"], words: ["CUBE", "TUBE", "LUBE", "RUDE"] },
    { targets: ["O", "R"], words: ["BORN", "CORN", "HORN", "TORN"] },
  ],
};

/** How many sets a game draws from each tier, in order: seven cases. */
export const DRAW_PLAN = [
  { tier: "tier1", count: 2 },
  { tier: "tier2", count: 2 },
  { tier: "tier3", count: 1 },
  { tier: "tier3x", count: 2 },
];

/**
 * Draw a game's seven sets from the bank with `random`: two from tier 1, two
 * from tier 2, one from tier 3, two double-letter sets from tier 3x. A set is
 * skipped when one of its words already appears in a set drawn earlier, so no
 * word ever shows twice in one game.
 */
export function drawSets(random) {
  const drawn = [];
  const usedWords = new Set();
  for (const step of DRAW_PLAN) {
    const pool = WORD_SETS[step.tier].slice();
    random.shuffle(pool);
    let taken = 0;
    for (const candidate of pool) {
      if (taken >= step.count) break;
      if (candidate.words.some((word) => usedWords.has(word))) continue;
      drawn.push(candidate);
      for (const word of candidate.words) usedWords.add(word);
      taken += 1;
    }
  }
  return drawn;
}
