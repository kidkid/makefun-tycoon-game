// A small seeded random number generator: the same seed gives the same street,
// which is what makes the screenshot scenes repeatable. Mulberry32, written here
// from the algorithm's definition, not copied from a library.

export function createRandom(seed) {
  let a = (seed >>> 0) | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from a weighted list, using the seeded random. */
export function pickWeighted(random, items) {
  let total = 0;
  for (const item of items) total += item.weight ?? 1;
  let roll = random() * total;
  for (const item of items) {
    roll -= item.weight ?? 1;
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

/** An integer in [min, max], inclusive. */
export function intBetween(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
