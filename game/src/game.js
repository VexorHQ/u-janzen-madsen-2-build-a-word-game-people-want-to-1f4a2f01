// The game itself: seven cases, one stolen letter per case — or two, in the
// hard double cases. A correct guess fills every blank of that letter at
// once, across all the words; a wrong guess is a strike; three strikes and the
// thief escapes with the round. A hint reveals one whole word for points.
// Solving a case with no strikes grows a streak: the second clean case in a
// row pays +200, the third +300, and so on. No timers, no hidden state:
// everything the player needs is on the board.
import {
  BEST_KEY,
  BONUS_PER_STRIKE_LEFT,
  HINTS_PER_ROUND,
  HINT_COST,
  POINTS_PER_BLANK,
  ROUNDS_PER_GAME,
  ROUNDS_TO_WIN,
  STREAK_BONUS_PER_STEP,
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
    /** Consecutive cases solved with no strikes; a streak of 2+ pays a bonus. */
    streak: 0,
    /** Bonus paid on the case that just closed (strikes left + streak). */
    roundBonus: 0,
    /** One 'solved' or 'failed' per finished round, in order. */
    roundResults: [],
    best: readBest(),
    roundResult: null,
    message: '',
    /** Word indexes filled by the latest action, for the flip animation. */
    lastFilled: [],
    /** The letter the latest action filled, for the flip animation. */
    lastLetter: '',
  };

  /** The case the player is working on. */
  function currentSet() {
    return game.sets[game.roundIndex];
  }

  /** The stolen letters of the current case (one, or two in a double case). */
  function targets() {
    return currentSet().targets;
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
      blanks: [...word].filter((letter) => set.targets.includes(letter)).length,
      filled: false,
    }));
    game.guessed = new Map();
    game.strikes = 0;
    game.hintsUsed = 0;
    game.roundScore = 0;
    game.roundBonus = 0;
    game.roundResult = null;
    game.lastFilled = [];
    game.lastLetter = '';
    game.screen = SCREEN_PLAY;
    game.message = set.targets.length > 1
      ? `Two letters were stolen from every word. Find both.`
      : `One letter was stolen from every word. Find it.`;
  }

  function startNewGame() {
    game.sets = drawSets(random);
    game.roundIndex = 0;
    game.score = 0;
    game.roundsSolved = 0;
    game.streak = 0;
    game.roundResults = [];
    game.screen = SCREEN_HOWTO;
    game.message = '';
    setupRound();
    game.screen = SCREEN_HOWTO;
  }

  /**
   * The letters of a word as the board shows them: each a letter or a blank.
   * A stolen letter shows the moment it is guessed — even in a double case,
   * where the word only closes once both letters are found.
   */
  function displayWord(entry) {
    const set = currentSet();
    return [...entry.word].map((letter) => ({
      letter,
      blank: set.targets.includes(letter) && !entry.filled && game.guessed.get(letter) !== 'correct',
      revealed: set.targets.includes(letter) && (entry.filled || game.guessed.get(letter) === 'correct'),
    }));
  }

  /** Fill every word whose stolen letters are all guessed now. */
  function fillWordsWith() {
    const filled = [];
    game.roundWords.forEach((entry, index) => {
      if (entry.filled) return;
      const open = [...entry.word].filter(
        (ch) => targets().includes(ch) && game.guessed.get(ch) !== 'correct',
      );
      if (open.length === 0) {
        entry.filled = true;
        filled.push(index);
      }
    });
    return filled;
  }

  function closeRound(result) {
    game.roundResult = result;
    game.roundResults.push(result);
    game.screen = SCREEN_ROUND;
    game.roundBonus = 0;
    if (result === 'solved') {
      game.roundsSolved += 1;
      const left = STRIKES_PER_ROUND - game.strikes;
      const strikeBonus = left * BONUS_PER_STRIKE_LEFT;
      let streakBonus = 0;
      if (game.strikes === 0) {
        game.streak += 1;
        if (game.streak >= 2) streakBonus = game.streak * STREAK_BONUS_PER_STEP;
      } else {
        game.streak = 0;
      }
      game.roundBonus = strikeBonus + streakBonus;
      game.score += game.roundBonus;
      game.roundScore += game.roundBonus;
      game.message = `Case closed! Bonus +${game.roundBonus} for ${left} strike${left === 1 ? '' : 's'} left`
        + (streakBonus > 0 ? ` and a clean streak ×${game.streak} (+${streakBonus}).` : '.');
    } else {
      game.streak = 0;
      const names = targets().join(' and ');
      game.message = `The thief got away — the stolen letter${targets().length > 1 ? 's were' : ' was'} ${names}.`;
    }
  }

  /**
   * Try `letter` as a stolen letter. Returns what happened: 'ignored' when
   * the letter cannot be played, 'wrong' for a strike, 'correct' for a fill
   * that leaves the case open, 'solved' or 'failed' when the round ends.
   */
  function guessLetter(raw) {
    if (game.screen !== SCREEN_PLAY) return 'ignored';
    const letter = String(raw).toUpperCase();
    if (!/^[A-Z]$/.test(letter) || game.guessed.has(letter)) return 'ignored';
    const set = currentSet();
    game.lastFilled = [];
    game.lastLetter = letter;
    if (set.targets.includes(letter)) {
      game.guessed.set(letter, 'correct');
      // +50 for each blank of this letter still hidden (words a hint already
      // revealed do not pay again).
      let direct = 0;
      for (const entry of game.roundWords) {
        if (!entry.filled) direct += [...entry.word].filter((ch) => ch === letter).length;
      }
      // The words whose tiles of this letter just turned over: every word
      // that holds the letter and was not already filled by a hint.
      game.lastFilled = game.roundWords
        .map((entry, index) => (!entry.filled && [...entry.word].includes(letter) ? index : -1))
        .filter((index) => index >= 0);
      fillWordsWith();
      game.score += direct * POINTS_PER_BLANK;
      game.roundScore += direct * POINTS_PER_BLANK;
      if (blanksLeft() === 0) {
        game.message = `The thief left ${direct} ${letter}'s behind. +${direct * POINTS_PER_BLANK}.`;
        closeRound('solved');
        return 'solved';
      }
      const left = targets().filter((t) => game.guessed.get(t) !== 'correct');
      game.message = `The ${letter}'s are yours. +${direct * POINTS_PER_BLANK}. Still missing: ${left.join(', ')}.`;
      return 'correct';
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
    game.message = `'${letter}' is not a stolen letter. ${left} strike${left === 1 ? '' : 's'} left.`;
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
    game.lastFilled = [game.roundWords.indexOf(entry)];
    game.lastLetter = '';
    game.hintsUsed += 1;
    game.score = Math.max(0, game.score - HINT_COST);
    game.roundScore -= HINT_COST;
    game.message = `Hint: "${entry.word}" — the stolen letter${targets().length > 1 ? 's' : ''} were hiding there. -${HINT_COST}.`;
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
    return 'next';
  }

  function startPlaying() {
    if (game.screen === SCREEN_HOWTO || game.screen === SCREEN_OVER) {
      if (game.screen === SCREEN_OVER) startNewGame();
      game.screen = SCREEN_PLAY;
      return 'start';
    }
    return game.screen;
  }

  startNewGame();

  return {
    game,
    currentSet,
    targets,
    blanksLeft,
    displayWord,
    startNewGame,
    startPlaying,
    guessLetter,
    useHint,
    nextRound,
  };
}
