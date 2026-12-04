// The case files: every set is one stolen letter and the words it was taken from.
// Each set was checked by hand and by script: exactly one letter (the target)
// fills every blank to make real English words, so no case has two answers.
// Tier 1 is the warm-up (common letters, 3 words), tier 2 the middle (4 words),
// tier 3 the hard cases (5 words, rare letters, heavy blanks).

export const WORD_SETS = {
  tier1: [
    { target: "A", words: ["SAND", "BATH", "CAP"] },
    { target: "E", words: ["GREEN", "SLEEP", "STREET"] },
    { target: "O", words: ["MOON", "BOOK", "COOK"] },
    { target: "I", words: ["PIG", "KID", "LID"] },
    { target: "T", words: ["TEA", "TOE", "TWO"] },
    { target: "S", words: ["PASS", "MESS", "KISS"] },
    { target: "R", words: ["AIR", "OAR", "EAR"] },
    { target: "N", words: ["BAND", "BEND", "BIND"] },
    { target: "L", words: ["LION", "LAMP", "LAKE"] },
    { target: "U", words: ["GLUE", "TRUE", "BLUE"] },
  ],
  tier2: [
    { target: "R", words: ["READ", "RIDE", "RUDE", "ROAD"] },
    { target: "P", words: ["PLAY", "PRAY", "PREY", "PLOY"] },
    { target: "M", words: ["MEND", "MIND", "MOLD", "MILD"] },
    { target: "H", words: ["HARD", "HEARD", "HOARD", "HERD"] },
    { target: "G", words: ["GOLD", "GONE", "GUM", "GIFT"] },
    { target: "B", words: ["BAND", "BEND", "BIND", "BOND"] },
    { target: "F", words: ["FIND", "FOND", "FUND", "FEED"] },
    { target: "K", words: ["BACK", "BEAK", "BOOK", "BARK"] },
    { target: "W", words: ["AWAY", "AWAKE", "AWARD", "AWOKE"] },
    { target: "V", words: ["LOVE", "LIVE", "LAVA", "LEVY"] },
  ],
  tier3: [
    { target: "J", words: ["JAM", "JUMP", "JOY", "JAZZ", "JELLY"] },
    { target: "X", words: ["NEXT", "TEXT", "TAX", "SEX", "MIX"] },
    { target: "Y", words: ["GYM", "MYTH", "LYRIC", "SYNC", "RHYTHM"] },
    { target: "V", words: ["VIVID", "RIVER", "OVEN", "VOWEL", "NAVY"] },
    { target: "K", words: ["KAYAK", "KIOSK", "KHAKI", "KUDOS", "KINK"] },
    { target: "Z", words: ["ZEBRA", "ZOO", "ZONE", "ZERO", "ZINC"] },
    { target: "E", words: ["SEVEN", "ELEVEN", "NEVER", "LEVEL", "BEEN"] },
    { target: "A", words: ["BANANA", "PAPAYA", "ALASKA", "CARAMEL", "JAGUAR"] },
    { target: "O", words: ["VOODOO", "BOOK", "LOOK", "MOON", "ZOOM"] },
    { target: "T", words: ["BUTTER", "BETTER", "BITTER", "BATTER", "BOTTLE"] },
  ],
};

/** How many sets a game draws from each tier, in order. */
export const DRAW_PLAN = [
  { tier: "tier1", count: 2 },
  { tier: "tier2", count: 2 },
  { tier: "tier3", count: 1 },
];

/**
 * Draw a game's five sets from the bank with `random`: two from tier 1, two from
 * tier 2, one from tier 3. A set is skipped when one of its words already appears
 * in a set drawn earlier, so no word ever shows twice in one game.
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
