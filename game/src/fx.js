// Motion choreography: every animation the game plays, in one place.
// Principles, from the motion skills (motion-design / anime.js / GSAP /
// Motion): Playful personality — 150-300 ms, ease-out-back overshoot,
// stagger from the centre, total under 500 ms. Success is a scale pop plus a
// particle burst (300-400 ms); error is a position shake, 2-3 oscillations,
// ±10 px, no overshoot. Transforms and opacity only — never layout
// properties, never linear for spatial movement. Three layers: primary
// (tiles), secondary (shadow, stamp), ambient (a slow brand pulse).
// prefers-reduced-motion lands everything in its final state at once.
// In ?shot mode (frozen) final states apply instantly and the confetti parks
// at deterministic positions, so a screenshot catches the celebration.
import { ROUNDS_TO_WIN } from './config.js';

const BOUNCE = 'cubic-bezier(0.175, 0.885, 0.32, 1.275)';
const CONFETTI_COLORS = ['#7c3aed', '#22d3ee', '#f472b6', '#fbbf24', '#a3e635'];

export function createFx(doc, options = {}) {
  const frozen = !!options.frozen;
  const reduced = !frozen && typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = frozen || reduced;

  /** Flip every freshly revealed tile, staggered out from the centre tile.
      A real 3D turn now (the card carries perspective): edge-on, a soft
      overshoot past flat, then settle — no jump to the final state. */
  function flipFresh() {
    const tiles = [...doc.querySelectorAll('.letter.fresh')];
    if (tiles.length === 0) return;
    const middle = (tiles.length - 1) / 2;
    tiles.forEach((tile, index) => {
      tile.classList.remove('fresh');
      if (still) return;
      const delay = Math.abs(index - middle) * 30;
      tile.animate(
        [
          { transform: 'rotateX(90deg) scale(0.9)', opacity: 0.5 },
          { transform: 'rotateX(-8deg) scale(1.03)', opacity: 1, offset: 0.65 },
          { transform: 'rotateX(0deg) scale(1)', opacity: 1 },
        ],
        { duration: 280, delay, easing: BOUNCE, fill: 'backwards' },
      );
    });
  }

  let revealTimer = 0;

  /** Replay the word-card entrance when a new screen of play opens, so the
      board glides in instead of teleporting: how-to → first case, and every
      next case. Gated by .settled, so a fast guess mid-entrance never
      restarts it twice. */
  function revealBoard() {
    if (still) return;
    const app = doc.getElementById('app');
    if (!app) return;
    app.classList.remove('settled');
    void app.offsetHeight;
    window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(() => app.classList.add('settled'), 650);
  }

  /** Shake the word cards (and the wrong key) after a wrong guess. */
  function shake() {
    if (still) return;
    const words = doc.getElementById('words');
    if (words) {
      words.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-10px)', offset: 0.2 },
          { transform: 'translateX(10px)', offset: 0.4 },
          { transform: 'translateX(-7px)', offset: 0.6 },
          { transform: 'translateX(7px)', offset: 0.8 },
          { transform: 'translateX(0)' },
        ],
        { duration: 350, easing: 'ease-in-out' },
      );
    }
  }

  /** Big neon confetti bursting from the middle of the board. */
  function burst(count = 24) {
    const layer = doc.getElementById('fx-layer');
    if (!layer) return;
    layer.replaceChildren();
    const rect = doc.getElementById('words')?.getBoundingClientRect()
      ?? { left: 0, top: 0, width: 800, height: 300 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < count; i += 1) {
      const piece = doc.createElement('span');
      piece.className = 'confetti';
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const angle = i * 2.39996;
      const radius = 70 + i * 16;
      const dx = Math.round(Math.cos(angle) * radius);
      const dy = Math.round(Math.sin(angle) * radius * 0.7 - 40);
      const rotate = (i * 47) % 360;
      const size = 8 + (i % 4) * 2;
      piece.style.width = `${size}px`;
      piece.style.height = `${size * 0.6}px`;
      piece.style.left = `${cx}px`;
      piece.style.top = `${cy}px`;
      layer.appendChild(piece);
      if (still) {
        piece.style.transform = `translate(${dx}px, ${dy}px) rotate(${rotate}deg)`;
        piece.style.opacity = '0.9';
      } else {
        piece.animate(
          [
            { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
            { transform: `translate(${dx * 0.6}px, ${dy * 0.6}px) rotate(${rotate / 2}deg)`, opacity: 1, offset: 0.55 },
            { transform: `translate(${dx}px, ${dy + 90}px) rotate(${rotate}deg)`, opacity: 0 },
          ],
          { duration: 850, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
        );
        window.setTimeout(() => piece.remove(), 900);
      }
    }
  }

  /** Slam the verdict chip onto the panel that is showing now. */
  function stamp(kind) {
    const panel = doc.querySelector('.overlay:not([hidden]) .stamp');
    if (!panel) return;
    const isOver = !!panel.closest('#overPanel');
    panel.textContent = isOver
      ? (kind === 'closed' ? 'CAUGHT' : 'AT LARGE')
      : (kind === 'closed' ? 'CASE CLOSED' : 'ESCAPED');
    panel.classList.remove('closed', 'escaped', 'show', 'frozen');
    panel.classList.add(kind);
    if (still) panel.classList.add('show', 'frozen');
    else panel.classList.add('show');
  }

  /** Visual answer to an action's result, after the board has repainted. */
  function react(result, game) {
    if (result === 'start' || result === 'next') {
      revealBoard();
    } else if (result === 'correct' || result === 'hint') {
      flipFresh();
    } else if (result === 'wrong') {
      shake();
    } else if (result === 'solved') {
      flipFresh();
      burst();
      stamp('closed');
    } else if (result === 'failed') {
      stamp('escaped');
    } else if (result === 'over') {
      burst(30);
      stamp(game.roundsSolved >= ROUNDS_TO_WIN ? 'closed' : 'escaped');
    }
  }

  /** Park the end-scene celebration for a screenshot: chip + confetti. */
  function freezeShot(name, game) {
    if (name === 'end') {
      burst(30);
      stamp(game.roundsSolved >= ROUNDS_TO_WIN ? 'closed' : 'escaped');
    }
  }

  return { react, freezeShot, flipFresh, shake, burst, stamp };
}
