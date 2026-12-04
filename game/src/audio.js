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
  let injected = null;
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
      if (injected) return injected;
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

  /**
   * Let the offline preview harness supply its own OfflineAudioContext so
   * every effect can be rendered to a file. The live game never calls this:
   * it keeps creating its own context lazily on the first gesture.
   */
  function useContext(ctx) {
    injected = ctx;
    context = ctx;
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
  function swish(at = 0) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const dur = 0.22;
      const start = ctx.currentTime + at;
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

  // Every effect takes an `at` offset (seconds from now) so the offline
  // preview can schedule the whole soundtrack in one render; the live game
  // always calls play() with the default 0 and hears each effect at once.
  const effects = {
    /** A key press: one short bright tick. */
    click(at = 0) {
      tone({ freq: 1350, at, dur: 0.035, type: 'square', gain: 0.035 });
    },
    /** A tile flipping over: a soft tick, a touch lower. */
    flip(at = 0) {
      tone({ freq: 880, at, dur: 0.05, type: 'triangle', gain: 0.05 });
    },
    /** A right letter: two notes climbing, E then A. */
    correct(at = 0) {
      tone({ freq: 659, at, dur: 0.11 });
      tone({ freq: 880, at: at + 0.07, dur: 0.14 });
    },
    /** A wrong letter: one low buzz sliding down. */
    wrong(at = 0) {
      tone({ freq: 150, slideTo: 95, at, dur: 0.18, type: 'sawtooth', gain: 0.07 });
    },
    /** A hint: paper swish plus a soft note. */
    hint(at = 0) {
      swish(at);
      tone({ freq: 520, at: at + 0.05, dur: 0.09, type: 'triangle', gain: 0.04 });
    },
    /** A case closed: a four-note climb, C E G C. */
    solve(at = 0) {
      [523, 659, 784, 1047].forEach((freq, i) => tone({ freq, at: at + i * 0.085, dur: 0.13 }));
    },
    /** A clean streak: the solve climb plus one bright sparkle on top. */
    streak(at = 0) {
      effects.solve(at);
      tone({ freq: 1319, at: at + 0.36, dur: 0.18, gain: 0.06 });
    },
    /** A case lost: three notes falling, A E C. */
    fail(at = 0) {
      [220, 165, 131].forEach((freq, i) => tone({ freq, at: at + i * 0.13, dur: 0.16, type: 'triangle' }));
    },
    /** The thief caught: the solve climb, slower and grander. */
    win(at = 0) {
      [523, 659, 784, 1047, 1319].forEach((freq, i) => tone({ freq, at: at + i * 0.11, dur: 0.2 }));
    },
    /** Opening the game (or playing again): a bright three-note lift, C E A. */
    open(at = 0) {
      [523, 659, 880].forEach((freq, i) => tone({ freq, at: at + i * 0.09, dur: 0.12, gain: 0.07 }));
    },
    /** Moving to the next case: one light sweep rising, A to A an octave up. */
    next(at = 0) {
      tone({ freq: 420, slideTo: 840, at, dur: 0.16, type: 'sine', gain: 0.05 });
    },
    /** A soft blip under the confetti burst when a case closes. */
    pop(at = 0) {
      tone({ freq: 1250, at, dur: 0.06, type: 'triangle', gain: 0.035 });
    },
  };

  /** Play a named effect; unknown names and muted sound do nothing. */
  function play(name, at = 0) {
    const effect = effects[name];
    if (effect) effect(at);
  }

  function toggleMuted() {
    muted = !muted;
    saveMuted();
    return muted;
  }

  return { play, toggleMuted, useContext, get muted() { return muted; }, get context() { return context; }, unlock: ensure };
}
