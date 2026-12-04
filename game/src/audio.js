// Sound, synthesized live with the Web Audio API: no audio files, no network,
// nothing to download. Every effect is a few oscillators (and one short noise
// burst for the hint's paper swish), so the whole soundtrack is code. The
// context is created lazily on the first user gesture — browsers refuse audio
// before one — and every call is a no-op when sound is muted or unavailable,
// so the game never breaks on a silent machine.
import { MUTED_KEY } from './config.js';

function readMuted() {
  try {
    return window.localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function createAudio() {
  let context = null;
  let muted = readMuted();

  function saveMuted() {
    try {
      window.localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
    } catch {
      // Storage can be off: the setting then lasts this visit only.
    }
  }

  /** The shared context, made on the first gesture that wants sound. */
  function ensure() {
    if (muted) return null;
    try {
      if (!context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        context = new AudioContext();
      }
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  /** One oscillator note: frequency, optional slide, length, wave, loudness. */
  function tone({ freq, slideTo, at = 0, dur = 0.12, type = 'sine', gain = 0.08 }) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + dur);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    } catch {
      // A failed note never breaks the game.
    }
  }

  /** A short burst of filtered noise: the hint's paper swish. */
  function swish() {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const dur = 0.22;
      const start = ctx.currentTime;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(500, start + dur);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.09, start);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      source.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      source.start(start);
    } catch {
      // A failed swish never breaks the game.
    }
  }

  const effects = {
    /** A key press: one short bright tick. */
    click() {
      tone({ freq: 1350, dur: 0.035, type: 'square', gain: 0.035 });
    },
    /** A tile flipping over: a soft tick, a touch lower. */
    flip() {
      tone({ freq: 880, dur: 0.05, type: 'triangle', gain: 0.05 });
    },
    /** A right letter: two notes climbing, E then A. */
    correct() {
      tone({ freq: 659, dur: 0.11 });
      tone({ freq: 880, at: 0.07, dur: 0.14 });
    },
    /** A wrong letter: one low buzz sliding down. */
    wrong() {
      tone({ freq: 150, slideTo: 95, dur: 0.18, type: 'sawtooth', gain: 0.07 });
    },
    /** A hint: paper swish plus a soft note. */
    hint() {
      swish();
      tone({ freq: 520, at: 0.05, dur: 0.09, type: 'triangle', gain: 0.04 });
    },
    /** A case closed: a four-note climb, C E G C. */
    solve() {
      [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, at: i * 0.085, dur: 0.13 }));
    },
    /** A clean streak: the solve climb plus one bright sparkle on top. */
    streak() {
      effects.solve();
      tone({ freq: 1319, at: 0.36, dur: 0.18, gain: 0.06 });
    },
    /** A case lost: three notes falling, A E C. */
    fail() {
      [220, 165, 131].forEach((freq, i) => tone({ freq, at: i * 0.13, dur: 0.16, type: 'triangle' }));
    },
    /** The thief caught: the solve climb, slower and grander. */
    win() {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => tone({ freq, at: i * 0.11, dur: 0.2 }));
    },
  };

  /** Play a named effect; unknown names and muted sound do nothing. */
  function play(name) {
    const effect = effects[name];
    if (effect) effect();
  }

  function toggleMuted() {
    muted = !muted;
    saveMuted();
    return muted;
  }

  return { play, toggleMuted, get muted() { return muted; }, unlock: ensure };
}
