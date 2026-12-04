// Keyboard and mouse: the tray is clicked or typed, Enter moves the game
// forward, H takes a hint. Every action redraws the board once.
import { SCREEN_HOWTO, SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND } from './game.js';

export function createInput(doc, api, renderer) {
  const game = api.game;

  function act(result) {
    if (result !== 'ignored') renderer.draw();
  }

  doc.getElementById('tray').addEventListener('click', (event) => {
    const key = event.target.closest('[data-letter]');
    if (key) act(api.guessLetter(key.dataset.letter));
  });
  doc.getElementById('hintBtn').addEventListener('click', () => act(api.useHint()));
  doc.getElementById('startBtn').addEventListener('click', () => act(api.startPlaying()));
  doc.getElementById('nextBtn').addEventListener('click', () => act(api.nextRound()));
  doc.getElementById('againBtn').addEventListener('click', () => act(api.startPlaying()));

  doc.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (game.screen === SCREEN_HOWTO && (key === 'Enter' || key === ' ')) {
      event.preventDefault();
      act(api.startPlaying());
    } else if (game.screen === SCREEN_ROUND && key === 'Enter') {
      event.preventDefault();
      act(api.nextRound());
    } else if (game.screen === SCREEN_OVER && key === 'Enter') {
      event.preventDefault();
      act(api.startPlaying());
    } else if (game.screen === SCREEN_PLAY) {
      if (/^[a-zA-Z]$/.test(key)) act(api.guessLetter(key));
      else if (key === 'h' || key === 'H') act(api.useHint());
    }
  });
}
