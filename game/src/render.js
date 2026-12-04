// Everything the player sees: the word cards, the letter tray, the case file
// (strikes, hints, streak, round), the feedback line and the three overlays.
// One draw() reads the whole game state and repaints it, so the board can
// never disagree with the rules. Freshly revealed tiles carry the 'fresh'
// class so the motion layer can flip them the moment they appear.
import { HINTS_PER_ROUND, ROUNDS_PER_GAME, ROUNDS_TO_WIN, STRIKES_PER_ROUND } from './config.js';
import { SCREEN_HOWTO, SCREEN_OVER, SCREEN_ROUND } from './game.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createRenderer(doc, api) {
  const game = api.game;
  const $ = (id) => doc.getElementById(id);
  const wordsEl = $('words');
  const trayEl = $('tray');
  const messageEl = $('message');
  const statusEl = $('status');

  /** One letter tile of a word card: a shown letter, an empty slot, or a found one. */
  function letterTile(cell, wordIndex) {
    const tile = doc.createElement('span');
    if (cell.blank) {
      tile.className = 'letter blank';
      tile.textContent = '';
      tile.setAttribute('aria-label', 'missing letter');
    } else if (cell.revealed) {
      tile.className = 'letter revealed'
        + (game.lastFilled.includes(wordIndex) ? ' fresh' : '');
      tile.textContent = cell.letter;
    } else {
      tile.className = 'letter';
      tile.textContent = cell.letter;
    }
    return tile;
  }

  function drawWords() {
    wordsEl.replaceChildren();
    game.roundWords.forEach((entry, index) => {
      const card = doc.createElement('div');
      card.className = 'word-card' + (entry.filled ? ' solved' : '');
      for (const cell of api.displayWord(entry)) card.appendChild(letterTile(cell, index));
      if (entry.filled) {
        const mark = doc.createElement('span');
        mark.className = 'word-mark';
        mark.textContent = '✓';
        card.appendChild(mark);
      }
      wordsEl.appendChild(card);
    });
  }

  function drawTray() {
    trayEl.replaceChildren();
    for (const letter of LETTERS) {
      const verdict = game.guessed.get(letter);
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'key' + (verdict === 'correct' ? ' correct' : verdict === 'wrong' ? ' wrong' : '');
      button.textContent = letter;
      button.dataset.letter = letter;
      button.setAttribute('aria-label', `letter ${letter}${verdict ? `, already tried` : ''}`);
      if (verdict) button.setAttribute('aria-disabled', 'true');
      trayEl.appendChild(button);
    }
  }

  function drawCaseFile() {
    $('roundLabel').textContent = `Case ${game.roundIndex + 1} of ${ROUNDS_PER_GAME}`;
    const dots = $('roundDots');
    dots.replaceChildren();
    for (let index = 0; index < ROUNDS_PER_GAME; index += 1) {
      const dot = doc.createElement('span');
      const result = game.roundResults[index];
      dot.className = 'dot' + (index === game.roundIndex ? ' current' : '') + (result === 'solved' ? ' solved' : result === 'failed' ? ' failed' : '');
      dots.appendChild(dot);
    }
    const streak = $('streakBadge');
    if (game.streak >= 2) {
      streak.hidden = false;
      streak.textContent = `STREAK ×${game.streak}`;
    } else {
      streak.hidden = true;
    }
    const strikes = $('strikes');
    strikes.replaceChildren();
    for (let index = 0; index < STRIKES_PER_ROUND; index += 1) {
      const slot = doc.createElement('span');
      slot.className = 'strike' + (index < game.strikes ? ' used' : '');
      slot.textContent = index < game.strikes ? '✕' : '·';
      strikes.appendChild(slot);
    }
    $('hintsLeft').textContent = `${HINTS_PER_ROUND - game.hintsUsed} hint${HINTS_PER_ROUND - game.hintsUsed === 1 ? '' : 's'} left`;
    $('score').textContent = String(game.score);
    $('best').textContent = String(game.best);
    const double = api.targets().length > 1;
    $('caseHint').textContent = double
      ? 'Two letters were stolen from every word. Find both.'
      : 'One letter was stolen from every word. Find the letter that fits them all.';
  }

  function drawRoundPanel() {
    const set = api.currentSet();
    $('roundTitle').textContent = game.roundResult === 'solved' ? 'Case closed!' : 'The thief got away…';
    $('roundWords').textContent = set.words.join('  ·  ');
    const names = set.targets.join(' and ');
    $('roundLetter').textContent = set.targets.length > 1
      ? `The stolen letters were ${names}.`
      : `The stolen letter was ${names}.`;
    const parts = [`This case: ${game.roundScore >= 0 ? '+' : ''}${game.roundScore}`];
    if (game.roundBonus > 0) parts.push(`includes +${game.roundBonus} bonus`);
    $('roundScore').textContent = parts.join(' — ');
    $('nextBtn').textContent = game.roundIndex + 1 >= ROUNDS_PER_GAME ? 'See the verdict' : 'Next case →';
  }

  function drawOverPanel() {
    const caught = game.roundsSolved >= ROUNDS_TO_WIN;
    $('overTitle').textContent = caught ? 'The thief is caught!' : 'The thief slipped away…';
    $('overLine').textContent = caught
      ? `You solved ${game.roundsSolved} of ${ROUNDS_PER_GAME} cases. The precinct is impressed.`
      : `You solved ${game.roundsSolved} of ${ROUNDS_PER_GAME} cases. The thief is still out there.`;
    $('overScore').textContent = String(game.score);
    $('overBest').textContent = String(game.best);
  }

  /** The mute button's label, from the audio state (set by input). */
  function drawMute(muted) {
    const button = $('muteBtn');
    if (!button) return;
    button.classList.toggle('muted', !!muted);
    button.querySelector('.mute-on').hidden = !!muted;
    button.querySelector('.mute-off').hidden = !muted;
    button.setAttribute('aria-label', muted ? 'Sound off — click to turn on' : 'Sound on — click to mute');
  }

  /** Repaint every part of the board from the game state. */
  function draw() {
    drawWords();
    drawTray();
    drawCaseFile();
    messageEl.textContent = game.message;
    statusEl.textContent = game.message;
    $('howto').hidden = game.screen !== SCREEN_HOWTO;
    $('roundPanel').hidden = game.screen !== SCREEN_ROUND;
    $('overPanel').hidden = game.screen !== SCREEN_OVER;
    if (game.screen === SCREEN_ROUND) drawRoundPanel();
    if (game.screen === SCREEN_OVER) drawOverPanel();
  }

  return { draw, drawMute };
}
