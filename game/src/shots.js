// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward with scripted guesses, so the frame is what a short game really
// looks like and the same seed always gives the same frame. The draw is fixed
// by the plan: rounds 1-2 tier 1, 3-4 tier 2, 5 tier 3, 6-7 tier 3x (double),
// so the scenes never hardcode a letter — they read the targets off the case.
import { SCREEN_OVER, SCREEN_PLAY } from './game.js';

/** `count` wrong letters: letters of the alphabet that are not stolen here. */
function wrongLetters(api, count) {
  const targets = api.targets();
  return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((letter) => !targets.includes(letter)).slice(0, count);
}

/** Guess every stolen letter of the current case, in order. */
function guessTargets(api) {
  for (const target of api.targets()) api.guessLetter(target);
}

/** Solve the current case cleanly, with no strikes and no hints. */
function solveClean(api) {
  guessTargets(api);
}

/** One wrong guess, then solve. */
function solveWithStrike(api) {
  api.guessLetter(wrongLetters(api, 1)[0]);
  guessTargets(api);
}

/**
 * Set the game to the named scene (start, play or end; any other name is
 * start) and return the screen to show.
 */
export function stageShot(name, api) {
  api.startNewGame();
  if (name === 'play') {
    api.startPlaying();
    // R1 clean, R2 clean (streak ×2), R3 one strike then solved (streak
    // reset), R4 clean, R5 clean (streak ×2 again).
    solveClean(api);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    solveWithStrike(api);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    // R6, the double case, mid-case: one wrong guess, a hint, then the first
    // stolen letter — some tiles gold, the second letter still blank.
    api.guessLetter(wrongLetters(api, 1)[0]);
    api.useHint();
    api.guessLetter(api.targets()[0]);
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    api.startPlaying();
    // R1 clean, R2 clean, R3 one strike then solved, R4 lost to three
    // strikes, R5 clean, R6 double solved, R7 clean: 6 of 7, the thief caught.
    solveClean(api);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    solveWithStrike(api);
    api.nextRound();
    for (const letter of wrongLetters(api, 3)) api.guessLetter(letter);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    guessTargets(api);
    api.nextRound();
    solveClean(api);
    api.nextRound();
    return SCREEN_OVER;
  }
  return api.game.screen;
}
