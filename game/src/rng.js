// Glowcap Hollow — seeded random numbers.
//
// The hollow is the same every run (fixed world seed) and every
// gameplay roll comes from a seeded stream, so the same inputs
// always produce the same game. Visual-only jitter (particles)
// may use Math.random; nothing that changes the game does.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll an integer in [min, max] from a stream.
export function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick one entry from an array with a stream.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// A tiny 2D value-noise field, built from a stream, for terrain.
export function makeNoise(rng, size) {
  const grid = [];
  for (let y = 0; y <= size; y++) {
    const row = [];
    for (let x = 0; x <= size; x++) row.push(rng());
    grid.push(row);
  }
  const smooth = (t) => t * t * (3 - 2 * t);
  return function noise(x, y) {
    const xi = Math.floor(x) % size;
    const yi = Math.floor(y) % size;
    const xf = smooth(x - Math.floor(x));
    const yf = smooth(y - Math.floor(y));
    const a = grid[yi][xi];
    const b = grid[yi][(xi + 1) % size];
    const c = grid[(yi + 1) % size][xi];
    const d = grid[(yi + 1) % size][(xi + 1) % size];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
