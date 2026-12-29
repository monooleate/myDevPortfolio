// The shape of the glass and the order in which its cells fill up with grains.
// Units are cells: one cell holds one grain.

import { createRandom } from '../lab/random.js';

export const GLASS = { w: 580, h: 880, x: 290, neck: 440, bulb: 410, half: 250, hole: 6.5 };
const FLOOR = 4; // the thickness of the glass at the ends
const WALL = 4;

/** Half of the inner width at u = 0 (neck) … 1 (end). */
export function halfWidth(u) {
  const { half, hole } = GLASS;
  const w = hole + (half - hole) * Math.sin((Math.min(1, u * 1.04) * Math.PI) / 2) ** 0.86;
  return u > 0.95 ? w - 30 * ((u - 0.95) / 0.05) ** 2.4 : w;
}

// Uneven layers look laid down by time, not drawn with a ruler.
const wave = (x) => 7 * Math.sin(x / 35 + 1) + 4.5 * Math.sin(x / 16 + 2) + 2.5 * Math.sin(x / 7.5);
const calm = (k) => Math.min(1, (GLASS.bulb - k) / 80);
/** The lower a cell's key, the earlier it fills. k: distance from the neck, x: from the axis. */
const lowKey = (k, x) => GLASS.bulb - k + Math.abs(x) * 0.42 + wave(x) * calm(k);
const topKey = (k, x) => k - Math.abs(x) * 0.16;

/**
 * order: for every cell of the picture its place in the filling, 1, 2, 3 … in the
 * lower bulb, -1, -2, -3 … in the upper one, 0 outside. The two key lists give the
 * height of the surface for any number of grains.
 */
export function createSand(seed = 7) {
  const { w, h, x, neck, bulb } = GLASS;
  const random = createRandom(seed);
  const order = new Float32Array(w * h);
  const fill = (dir) => {
    const cells = [];
    for (let k = 2; k < bulb - FLOOR; k++) {
      const reach = Math.floor(halfWidth(k / bulb) - WALL);
      for (let dx = -reach; dx <= reach; dx++) {
        const key = dir > 0 ? lowKey(k, dx) + random() * 2.5 : topKey(k, dx) + random() * 2;
        cells.push({ key, at: (neck + dir * k) * w + x + dx });
      }
    }
    cells.sort((a, b) => a.key - b.key);
    cells.forEach((c, i) => { order[c.at] = dir * (i + 1); });
    return Float32Array.from(cells, (c) => c.key);
  };
  const low = fill(1);
  const top = fill(-1);
  const level = (keys, n) => keys[Math.min(keys.length - 1, Math.max(0, Math.round(n) - 1))];

  /** Surface height (picture row) over column dx, with n grains in the bulb. */
  const lowSurface = (n, dx) => {
    const key = level(low, n);
    let k = bulb;
    for (let i = 0; i < 3; i++) k = bulb - (key - Math.abs(dx) * 0.42 - wave(dx) * calm(k)); // calm depends on k a little
    return neck + Math.min(bulb - FLOOR, Math.max(2, k));
  };
  const topSurface = (n, dx) => neck - Math.max(2, level(top, n) + Math.abs(dx) * 0.16);
  return { order, room: { low: low.length, top: top.length }, lowSurface, topSurface };
}

/** Row and column of the n-th grain of the upper bulb, the one nearest to column `aim`. */
export function findTop(order, n, aim, spread = 60) {
  const { w, neck, x } = GLASS;
  let best = null;
  for (let row = 0; row < neck; row++) {
    for (let col = x; col < w; col++) {
      const o = -order[row * w + col];
      if (o <= 0 || Math.abs(o - n) > spread) continue;
      const far = Math.abs(col - x - aim);
      if (!best || far < best.far) best = { far, col, row };
    }
  }
  return best && [best.col, best.row];
}
