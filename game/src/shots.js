// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward with scripted guesses, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY } from './game.js';

/** The first letter of `choices` that is not the round's stolen letter. */
function aWrongLetter(api, choices) {
  const target = api.currentSet().target;
  return choices.find((letter) => letter !== target);
}

/** `count` different wrong letters, none of them the stolen one. */
function wrongLetters(api, count) {
  const target = api.currentSet().target;
  return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((letter) => letter !== target).slice(0, count);
}

function guessTarget(api) {
  return api.guessLetter(api.currentSet().target);
}

/**
 * Set the game to the named scene (start, play or end; any other name is
 * start) and return the screen to show.
 */
export function stageShot(name, api) {
  api.startNewGame();
  if (name === 'play') {
    // Round 1: one wrong guess, then the letter — case closed, on to round 2.
    api.startPlaying();
    api.guessLetter(aWrongLetter(api, ['Q', 'Z', 'X']));
    guessTarget(api);
    api.nextRound();
    // Round 2, mid-case: a wrong guess and a hint, the case still open.
    api.guessLetter(aWrongLetter(api, ['Z', 'Q', 'X']));
    api.useHint();
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    api.startPlaying();
    // Rounds 1-3 solved (round 1 with one wrong guess first), round 4 lost to
    // three strikes, round 5 solved: the verdict screen of a real game.
    api.guessLetter(aWrongLetter(api, ['Q', 'Z', 'X']));
    guessTarget(api);
    api.nextRound();
    guessTarget(api);
    api.nextRound();
    guessTarget(api);
    api.nextRound();
    for (const letter of wrongLetters(api, 3)) api.guessLetter(letter);
    api.nextRound();
    guessTarget(api);
    api.nextRound();
    return SCREEN_OVER;
  }
  return api.game.screen;
}
