// The game itself: five cases, one stolen letter per case, three strikes per
// case. A correct guess fills every blank of that letter at once, across all
// the words; a wrong guess is a strike; three strikes and the thief escapes
// with the round. A hint reveals one whole word for points. No timers, no
// hidden state: everything the player needs is on the board.
import {
  BEST_KEY,
  BONUS_PER_STRIKE_LEFT,
  HINTS_PER_ROUND,
  HINT_COST,
  POINTS_PER_BLANK,
  ROUNDS_PER_GAME,
  STRIKES_PER_ROUND,
} from './config.js';
import { drawSets } from './words.js';

export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

export function createGame(random) {
  function readBest() {
    try {
      return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Storage can be off (private windows): the best score then lasts this visit only.
    }
  }

  const game = {
    screen: SCREEN_HOWTO,
    sets: [],
    roundIndex: 0,
    /** The words of the current case, each with its blanks filled or not. */
    roundWords: [],
    /** Letters already tried this round, to their verdict. */
    guessed: new Map(),
    strikes: 0,
    hintsUsed: 0,
    score: 0,
    roundScore: 0,
    roundsSolved: 0,
    /** One 'solved' or 'failed' per finished round, in order. */
    roundResults: [],
    best: readBest(),
    roundResult: null,
    message: '',
  };

  /** The case the player is working on. */
  function currentSet() {
    return game.sets[game.roundIndex];
  }

  /** How many blanks the case still holds, across its unfilled words. */
  function blanksLeft() {
    let count = 0;
    for (const word of game.roundWords) {
      if (!word.filled) count += word.blanks;
    }
    return count;
  }

  /** Lay out a fresh round from the next drawn set. */
  function setupRound() {
    const set = currentSet();
    game.roundWords = set.words.map((word) => ({
      word,
      blanks: [...word].filter((letter) => letter === set.target).length,
      filled: false,
    }));
    game.guessed = new Map();
    game.strikes = 0;
    game.hintsUsed = 0;
    game.roundScore = 0;
    game.roundResult = null;
    game.screen = SCREEN_PLAY;
    game.message = `One letter was stolen from every word. Find it.`;
  }

  function startNewGame() {
    game.sets = drawSets(random);
    game.roundIndex = 0;
    game.score = 0;
    game.roundsSolved = 0;
    game.roundResults = [];
    game.screen = SCREEN_HOWTO;
    game.message = '';
    setupRound();
    game.screen = SCREEN_HOWTO;
  }

  /** The letters of a word as the board shows them: each a letter or a blank. */
  function displayWord(entry) {
    const set = currentSet();
    return [...entry.word].map((letter) => ({
      letter,
      blank: letter === set.target && !entry.filled,
      revealed: letter === set.target && entry.filled,
    }));
  }

  function closeRound(result) {
    game.roundResult = result;
    game.roundResults.push(result);
    game.screen = SCREEN_ROUND;
    if (result === 'solved') {
      game.roundsSolved += 1;
      const bonus = (STRIKES_PER_ROUND - game.strikes) * BONUS_PER_STRIKE_LEFT;
      game.score += bonus;
      game.roundScore += bonus;
      game.message = `Case closed! Bonus +${bonus} for ${STRIKES_PER_ROUND - game.strikes} strike${STRIKES_PER_ROUND - game.strikes === 1 ? '' : 's'} left.`;
    } else {
      game.message = `The thief got away — the stolen letter was ${currentSet().target}.`;
    }
  }

  /**
   * Try `letter` as the stolen letter. Returns what happened: 'ignored' when
   * the letter cannot be played, 'wrong' for a strike, 'correct' for a fill,
   * 'solved' or 'failed' when the round ends on this guess.
   */
  function guessLetter(raw) {
    if (game.screen !== SCREEN_PLAY) return 'ignored';
    const letter = String(raw).toUpperCase();
    if (!/^[A-Z]$/.test(letter) || game.guessed.has(letter)) return 'ignored';
    const set = currentSet();
    if (letter === set.target) {
      game.guessed.set(letter, 'correct');
      const filled = blanksLeft();
      for (const word of game.roundWords) word.filled = true;
      const points = filled * POINTS_PER_BLANK;
      game.score += points;
      game.roundScore += points;
      game.message = `The thief left ${filled} ${letter}'s behind. +${points}.`;
      closeRound('solved');
      return 'solved';
    }
    game.guessed.set(letter, 'wrong');
    game.strikes += 1;
    if (game.strikes >= STRIKES_PER_ROUND) {
      for (const word of game.roundWords) word.filled = true;
      game.message = `Three strikes — the thief got away.`;
      closeRound('failed');
      return 'failed';
    }
    const left = STRIKES_PER_ROUND - game.strikes;
    game.message = `'${letter}' is not the stolen letter. ${left} strike${left === 1 ? '' : 's'} left.`;
    return 'wrong';
  }

  /**
   * Reveal the first unsolved word, for points. Returns 'ignored' when no hint
   * is left or the round is not running.
   */
  function useHint() {
    if (game.screen !== SCREEN_PLAY || game.hintsUsed >= HINTS_PER_ROUND) return 'ignored';
    const entry = game.roundWords.find((word) => !word.filled);
    if (!entry) return 'ignored';
    entry.filled = true;
    game.hintsUsed += 1;
    game.score = Math.max(0, game.score - HINT_COST);
    game.roundScore -= HINT_COST;
    game.message = `Hint: "${entry.word}" — the ${currentSet().target}'s were hiding there. -${HINT_COST}.`;
    if (blanksLeft() === 0) {
      closeRound('solved');
      return 'solved';
    }
    return 'hint';
  }

  /** Move to the next case, or to the end of the game after the last one. */
  function nextRound() {
    if (game.screen !== SCREEN_ROUND) return 'ignored';
    if (game.roundIndex + 1 >= ROUNDS_PER_GAME) {
      if (game.score > game.best) {
        game.best = game.score;
        saveBest(game.best);
      }
      game.screen = SCREEN_OVER;
      return 'over';
    }
    game.roundIndex += 1;
    setupRound();
    return 'play';
  }

  function startPlaying() {
    if (game.screen === SCREEN_HOWTO || game.screen === SCREEN_OVER) {
      if (game.screen === SCREEN_OVER) startNewGame();
      game.screen = SCREEN_PLAY;
    }
    return game.screen;
  }

  startNewGame();

  return {
    game,
    currentSet,
    blanksLeft,
    displayWord,
    startNewGame,
    startPlaying,
    guessLetter,
    useHint,
    nextRound,
  };
}
