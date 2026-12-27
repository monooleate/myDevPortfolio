// Ants looking for food. They see only three spots right ahead of them and know
// nothing of the map; the path comes from the two scents they leave behind.
// A scent is stronger the fresher the ant's memory of its starting point, and
// every cell keeps the strongest one, so the scent grows towards the goal.

import { createRandom } from '../lab/random.js';

export const GRID = { w: 200, h: 112 };
const { w: W, h: H } = GRID;
const TUNE = { fade: 0.99, jitter: 0.24, turn: 0.35, lost: 0.02 }; // scent kept per step; steering per step (rad); chance of ignoring the scent
const SIGHT = 5; // cells
const ANGLE = 0.6; // rad
const SPEED = 1; // cells per step
export const SPOT = 5; // radius of nest and food

export function createColony({ ants = 500, evaporation = 0.004, seed = 1, nest = [30, 56], food = [170, 56], wall = null } = {}) {
  const random = createRandom(seed);
  const colony = {
    t: 0, nest, food, evaporation, delivered: 0, trips: [], list: [],
    wall: wall ? Uint8Array.from(wall) : new Uint8Array(W * H),
    home: new Float32Array(W * H), // leads back to the nest
    meal: new Float32Array(W * H), // leads to the food
  };
  colony.resize = (count) => {
    while (colony.list.length < count) {
      const a = 2 * Math.PI * random();
      colony.list.push({ x: colony.nest[0], y: colony.nest[1], a, full: false, scent: 1, steps: 0, seen: false });
    }
    colony.list.length = count;
  };
  colony.clear = () => {
    colony.home.fill(0);
    colony.meal.fill(0);
    colony.trips = [];
    colony.delivered = 0;
    colony.t = 0;
    const count = colony.list.length;
    colony.list = [];
    colony.resize(count);
  };
  const blocked = (x, y) => x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || colony.wall[(y | 0) * W + (x | 0)] === 1;
  const smell = (field, x, y) => {
    if (blocked(x, y)) return -1;
    const i = (y | 0) * W + (x | 0);
    return Math.max(field[i], field[i - 1], field[i + 1], field[i - W], field[i + W]);
  };

  colony.step = () => {
    const { home, meal, list } = colony;
    const keep = 1 - colony.evaporation;
    for (let i = 0; i < home.length; i++) {
      home[i] *= keep;
      meal[i] *= keep;
    }
    for (const ant of list) {
      const goal = ant.full ? colony.nest : colony.food;
      const dx = goal[0] - ant.x;
      const dy = goal[1] - ant.y;
      const far = Math.hypot(dx, dy);
      if (far < SPOT) {
        if (ant.seen) colony.trips.push(ant.steps * SPEED + 2 * SPOT); // the spots have a size
        if (colony.trips.length > 400) colony.trips.splice(0, 200);
        if (ant.full) colony.delivered++;
        ant.full = !ant.full;
        ant.a += Math.PI;
        ant.scent = 1;
        ant.steps = 0;
        ant.seen = true;
        continue;
      }
      const field = ant.full ? home : meal;
      const at = (turn) => {
        const cx = Math.cos(ant.a + turn) * SIGHT;
        const cy = Math.sin(ant.a + turn) * SIGHT;
        return blocked(ant.x + cx / 2, ant.y + cy / 2) ? -1 : smell(field, ant.x + cx, ant.y + cy); // no smelling through walls
      };
      const l = at(-ANGLE);
      const m = at(0);
      const r = at(ANGLE);
      if (far < SPOT + 6) ant.a = Math.atan2(dy, dx);
      else if (Math.max(l, m, r) > 0.0005 && random() > TUNE.lost) {
        if (l > m && l >= r) ant.a -= TUNE.turn;
        else if (r > m) ant.a += TUNE.turn;
        ant.a += (random() - 0.5) * TUNE.jitter;
      } else ant.a += (random() - 0.5) * 0.7;
      const x = ant.x + Math.cos(ant.a) * SPEED;
      const y = ant.y + Math.sin(ant.a) * SPEED;
      if (blocked(x, y)) {
        ant.a += (random() < 0.5 ? 1 : -1) * (0.8 + random() * 1.6);
        if (blocked(ant.x, ant.y)) [ant.x, ant.y] = colony.nest; // a wall was drawn on it
      } else {
        ant.x = x;
        ant.y = y;
      }
      ant.steps++;
      ant.scent *= TUNE.fade;
      const own = ant.full ? meal : home;
      const i = (ant.y | 0) * W + (ant.x | 0);
      if (ant.scent > own[i]) own[i] = ant.scent;
      if (ant.steps > 1500) { // lost: starts again from the nest
        [ant.x, ant.y] = colony.nest;
        Object.assign(ant, { a: 2 * Math.PI * random(), full: false, scent: 1, steps: 0, seen: false });
      }
    }
    colony.t++;
  };
  /** The field has changed: only trips started from now on are measured. */
  colony.remeasure = () => {
    colony.trips = [];
    for (const ant of colony.list) ant.seen = false;
  };
  /** Mean length of the last trips, in cells. */
  colony.recent = (count = 60) => {
    if (colony.trips.length < 20) return null;
    const last = colony.trips.slice(-count);
    return last.reduce((a, b) => a + b, 0) / last.length;
  };
  colony.resize(ants);
  return colony;
}

/** Shortest way around the walls: Dijkstra on the grid, then corners cut straight. */
export function shortest(wall, from, to) {
  const N = W * H;
  const start = Math.floor(from[1]) * W + Math.floor(from[0]);
  const end = Math.floor(to[1]) * W + Math.floor(to[0]);
  const dist = new Float64Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const buckets = [[start]]; // distances grow by 1 or √2, so a bucket per half cell is enough
  dist[start] = 0;
  const done = new Uint8Array(N);
  for (let b = 0; b < buckets.length; b++) {
    const list = buckets[b];
    if (!list) continue;
    for (let q = 0; q < list.length; q++) {
      const i = list[q];
      if (done[i]) continue;
      done[i] = 1;
      const x = i % W;
      const y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if ((!dx && !dy) || nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
          const j = ny * W + nx;
          if (wall[j] || (dx && dy && (wall[y * W + nx] || wall[ny * W + x]))) continue;
          const d = dist[i] + (dx && dy ? Math.SQRT2 : 1);
          if (d < dist[j] - 1e-9) {
            dist[j] = d;
            prev[j] = i;
            (buckets[Math.floor(d * 2)] ??= []).push(j);
          }
        }
      }
    }
  }
  if (!Number.isFinite(dist[end])) return null;
  const path = [];
  for (let i = end; i !== -1; i = prev[i]) path.push([(i % W) + 0.5, ((i / W) | 0) + 0.5]);
  path.reverse();
  const free = ([x0, y0], [x1, y1]) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
    for (let s = 0; s <= n; s++) if (wall[((y0 + ((y1 - y0) * s) / n) | 0) * W + ((x0 + ((x1 - x0) * s) / n) | 0)]) return false;
    return true;
  };
  const line = [path[0]];
  let i = 0;
  while (i < path.length - 1) {
    let j = path.length - 1;
    while (j > i + 1 && !free(path[i], path[j])) j--;
    line.push(path[j]);
    i = j;
  }
  let length = 0;
  for (let k = 1; k < line.length; k++) length += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
  return { line, length };
}

/** Ready-made fields; `open` returns the walls after the shortcut has opened. */
export function paint(wall, x0, y0, x1, y1, on = 1) {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) wall[y * W + x] = on;
}
export const FIELDS = {
  empty: () => new Uint8Array(W * H),
  /** One wall with a near and a far gap. */
  bridge: () => {
    const f = new Uint8Array(W * H);
    paint(f, 96, 0, 102, H);
    paint(f, 96, 34, 102, 48, 0);
    paint(f, 96, 94, 102, 108, 0);
    return f;
  },
  /** Only the far gap; the near one opens later. */
  shortcut: () => {
    const f = new Uint8Array(W * H);
    paint(f, 96, 0, 102, H);
    paint(f, 96, 94, 102, 108, 0);
    return f;
  },
  maze: () => {
    const f = new Uint8Array(W * H);
    paint(f, 58, 0, 63, 78);
    paint(f, 98, 34, 103, H);
    paint(f, 138, 0, 143, 78);
    return f;
  },
};
