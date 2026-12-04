// Boot and the one screen: input is wired once, the renderer paints what is
// there after every action. The game moves between four screens: how to play,
// playing, the end of a case and the end of the game.
//
// ?seed=N fixes the seven cases a game draws. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot. In shot mode the motion layer is
// frozen — animations land in their final state and the confetti parks —
// and no sound is made.
import { createRandom } from './random.js';
import { createGame } from './game.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createFx } from './fx.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const api = createGame(createRandom(seed));
const renderer = createRenderer(document, api);
const audio = createAudio();
const fx = createFx(document, { frozen: !!shot });

function runShot(name) {
  document.body.classList.add('shot-mode');
  stageShot(name, api);
  let painted = 0;
  function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      fx.freezeShot(name, api.game);
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(document, api, renderer, audio, fx);
  renderer.drawMute(audio.muted);
  renderer.draw();
  // Tile entrance runs once, on first paint only: after 650 ms the board is
  // settled, so later repaints (every guess) never replay the entrance.
  window.setTimeout(() => document.getElementById('app').classList.add('settled'), 650);
}

if (shot) runShot(shot);
else runGame();
