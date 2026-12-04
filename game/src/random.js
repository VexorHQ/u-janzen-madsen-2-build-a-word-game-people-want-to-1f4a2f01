// A small seeded random source, so one seed always draws the same five cases
// and the screenshots always show the same game.

/** Mulberry32: a tiny generator with a full 32-bit period for our draws. */
export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  /** Shuffle `items` in place, drawing from this generator. */
  function shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const other = Math.floor(next() * (index + 1));
      const held = items[index];
      items[index] = items[other];
      items[other] = held;
    }
    return items;
  }
  return { next, shuffle };
}
