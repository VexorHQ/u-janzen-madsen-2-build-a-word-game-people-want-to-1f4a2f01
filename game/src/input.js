// Keyboard and mouse: the tray is clicked or typed, Enter moves the game
// forward, H takes a hint, M mutes the sound. Every action flows through
// act(): the game answers, the board repaints, the motion layer reacts and
// the sound plays — in that order, so the picture, the motion and the sound
// can never disagree about what just happened.
import { ROUNDS_TO_WIN } from './config.js';
import { SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND } from './game.js';

export function createInput(doc, api, renderer, audio, fx) {
  const game = api.game;

  /** The sound for an action's result; the streak sparkle replaces the solve chime. */
  function soundFor(result) {
    if (result === 'correct') return 'correct';
    if (result === 'wrong') return 'wrong';
    if (result === 'hint') return 'hint';
    if (result === 'failed') return 'fail';
    if (result === 'solved') return game.roundBonus > 0 && game.streak >= 2 ? 'streak' : 'solve';
    if (result === 'over') return game.roundsSolved >= ROUNDS_TO_WIN ? 'win' : 'fail';
    return null;
  }

  function act(result) {
    if (result === 'ignored') return;
    renderer.draw();
    fx.react(result, game);
    const sound = soundFor(result);
    if (sound) audio.play(sound);
  }

  function actButton(result) {
    // A button press is a gesture: unlock audio first, then play the game.
    audio.unlock();
    if (result === 'ignored') {
      audio.play('click');
      return;
    }
    act(result);
  }

  function toggleMute() {
    const muted = audio.toggleMuted();
    renderer.drawMute(muted);
    if (!muted) audio.play('click');
  }

  doc.getElementById('tray').addEventListener('click', (event) => {
    const key = event.target.closest('[data-letter]');
    if (key) actButton(api.guessLetter(key.dataset.letter));
  });
  doc.getElementById('hintBtn').addEventListener('click', () => actButton(api.useHint()));
  doc.getElementById('startBtn').addEventListener('click', () => actButton(api.startPlaying()));
  doc.getElementById('nextBtn').addEventListener('click', () => actButton(api.nextRound()));
  doc.getElementById('againBtn').addEventListener('click', () => actButton(api.startPlaying()));
  doc.getElementById('muteBtn').addEventListener('click', toggleMute);

  doc.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'm' || key === 'M') {
      toggleMute();
      return;
    }
    if (game.screen === SCREEN_HOWTO && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      actButton(api.startPlaying());
    } else if (game.screen === SCREEN_ROUND && key === 'Enter') {
      event.preventDefault();
      actButton(api.nextRound());
    } else if (game.screen === SCREEN_OVER && key === 'Enter') {
      event.preventDefault();
      actButton(api.startPlaying());
    } else if (game.screen === SCREEN_PLAY) {
      if (/^[a-zA-Z]$/.test(key)) actButton(api.guessLetter(key));
      else if (key === 'h' || key === 'H') actButton(api.useHint());
    }
  });
}
