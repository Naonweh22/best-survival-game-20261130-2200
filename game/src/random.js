// A small deterministic random source (mulberry32): the same seed always grows the same
// clearing, spawns the same wolves and deals the same hits, so a screenshot scene replays.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from `next`. */
export function rangeInt(next, min, max) {
  return min + Math.floor(next() * (max - min + 1));
}

/** A float in [min, max) from `next`. */
export function range(next, min, max) {
  return min + next() * (max - min);
}
