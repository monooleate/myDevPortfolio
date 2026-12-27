// Cutting rectangles from one board. The puzzle is made by sawing a full board
// apart, so a layout without waste always exists. The solver only makes cuts
// that run from edge to edge, as a panel saw does (guillotine cuts).

import { createRandom } from '../lab/random.js';

export const BOARD = { w: 2800, h: 2070 }; // mm, a common chipboard size
const GRID = 10; // mm
const MIN = 260;

/** n parts whose areas add up to the whole board; `home` is one perfect layout. */
export function createPuzzle(n, seed) {
  const random = createRandom(seed);
  const parts = [{ x: 0, y: 0, w: BOARD.w, h: BOARD.h }];
  while (parts.length < n) {
    // usually the biggest part is cut, so the sizes stay workable
    parts.sort((a, b) => b.w * b.h - a.w * a.h);
    const i = random() < 0.7 ? 0 : Math.min(parts.length - 1, Math.floor(random() * 3));
    const p = parts[i];
    const across = p.w === p.h ? random() < 0.5 : random() < 0.8 ? p.w > p.h : p.w < p.h;
    const side = across ? p.w : p.h;
    if (side < 2 * MIN) continue;
    const at = Math.round(Math.min(side - MIN, Math.max(MIN, side * (0.3 + 0.4 * random()))) / GRID) * GRID;
    parts.splice(i, 1, ...(across
      ? [{ ...p, w: at }, { ...p, x: p.x + at, w: p.w - at }]
      : [{ ...p, h: at }, { ...p, y: p.y + at, h: p.h - at }]));
  }
  return parts
    .sort((a, b) => b.w * b.h - a.w * a.h)
    .map((p, id) => {
      const turned = random() < 0.5; // hides how the part lay on the board
      return { id, w: turned ? p.h : p.w, h: turned ? p.w : p.h, home: { x: p.x, y: p.y, turned } };
    });
}

export const area = (p) => p.w * p.h;
export const boardArea = BOARD.w * BOARD.h;
/** Size of a part as it lies. */
export const lying = (part, turned) => (turned ? { w: part.h, h: part.w } : { w: part.w, h: part.h });

/** Does a placed part stay on the board without covering another one? */
export function fits(spot, others) {
  if (spot.x < 0 || spot.y < 0 || spot.x + spot.w > BOARD.w || spot.y + spot.h > BOARD.h) return false;
  return others.every((o) => spot.x + spot.w <= o.x || o.x + o.w <= spot.x || spot.y + spot.h <= o.y || o.y + o.h <= spot.y);
}

/** Pulls a dropped part to nearby edges (board and other parts). */
export function snap(spot, others, reach) {
  const best = (from, size, edges) => {
    let move = 0;
    let dist = reach;
    for (const e of edges) {
      for (const d of [e - from, e - (from + size)]) {
        if (Math.abs(d) < dist) {
          dist = Math.abs(d);
          move = d;
        }
      }
    }
    return from + move;
  };
  const x = best(spot.x, spot.w, [0, BOARD.w, ...others.flatMap((o) => [o.x, o.x + o.w])]);
  const y = best(spot.y, spot.h, [0, BOARD.h, ...others.flatMap((o) => [o.y, o.y + o.h])]);
  return { ...spot, x, y };
}

/**
 * Lays the parts down in the given order, each into the free rectangle it fits
 * most tightly, then cuts the rest of that rectangle in two.
 * plan: [{ id, turn: 0 best | 1 as is | 2 turned, split: 0 short | 1 long }]
 */
export function layOut(parts, plan) {
  const free = [{ x: 0, y: 0, w: BOARD.w, h: BOARD.h }];
  const placed = [];
  let used = 0;
  for (const { id, turn, split } of plan) {
    const part = parts[id];
    let best = null;
    for (let f = 0; f < free.length; f++) {
      for (const turned of [false, true]) {
        if ((turn === 1 && turned) || (turn === 2 && !turned)) continue;
        const s = lying(part, turned);
        const dw = free[f].w - s.w;
        const dh = free[f].h - s.h;
        if (dw < 0 || dh < 0) continue;
        const score = Math.min(dw, dh) * 10000 + Math.max(dw, dh);
        if (!best || score < best.score) best = { score, f, turned, s, dw, dh };
      }
    }
    if (!best) continue;
    const r = free[best.f];
    const { s, dw, dh } = best;
    placed.push({ id, x: r.x, y: r.y, w: s.w, h: s.h, turned: best.turned });
    used += s.w * s.h;
    const flat = split ? dw > dh : dw <= dh;
    const rest = flat
      ? [{ x: r.x + s.w, y: r.y, w: dw, h: s.h }, { x: r.x, y: r.y + s.h, w: r.w, h: dh }]
      : [{ x: r.x + s.w, y: r.y, w: dw, h: r.h }, { x: r.x, y: r.y + s.h, w: s.w, h: dh }];
    free.splice(best.f, 1, ...rest.filter((q) => q.w > 0 && q.h > 0));
  }
  return { placed, used };
}

/** Random local search: keep a change if the layout is not worse, start over when stuck. */
export function createSolver(parts, seed = 1) {
  const random = createRandom(seed);
  const pick = (n) => Math.floor(random() * n);
  const n = parts.length;
  const fresh = () => {
    const plan = parts.map(({ id }) => ({ id, turn: 0, split: pick(2) }));
    for (let i = 0; i < n; i++) { // roughly big to small
      const j = Math.min(n - 1, i + pick(4));
      [plan[i], plan[j]] = [plan[j], plan[i]];
    }
    return plan;
  };
  const plan0 = parts.map(({ id }) => ({ id, turn: 0, split: 0 }));
  let plan = plan0;
  let now = layOut(parts, plan);
  let stuck = 0;
  const solver = { tries: 1, best: now, first: now, history: [[1, now.used]] };
  solver.run = (count) => {
    for (let k = 0; k < count && solver.best.used < boardArea; k++) {
      let next;
      if (stuck > 60 * n) {
        next = fresh();
        now = { used: 0 };
        stuck = 0;
      } else {
        next = plan.slice();
        for (let m = 1 + pick(2); m > 0; m--) {
          const i = pick(n);
          const what = random();
          if (what < 0.5) {
            const [moved] = next.splice(i, 1);
            next.splice(pick(n), 0, moved);
          } else if (what < 0.75) next[i] = { ...next[i], turn: pick(3) };
          else next[i] = { ...next[i], split: 1 - next[i].split };
        }
      }
      const got = layOut(parts, next);
      solver.tries++;
      stuck = got.used > now.used ? 0 : stuck + 1;
      if (got.used >= now.used) {
        plan = next;
        now = got;
      }
      if (got.used > solver.best.used) {
        solver.best = got;
        solver.history.push([solver.tries, got.used]);
      }
    }
  };
  return solver;
}

/** log10 of the number of orders and orientations: n! · 2^n. */
export function logVariants(n) {
  let s = n * Math.log10(2);
  for (let i = 2; i <= n; i++) s += Math.log10(i);
  return s;
}

/** Boards saved a month when the same parts are cut with less waste. */
export const boardsSaved = (boards, wasteNow, wasteThen) => boards * (1 - (1 - wasteNow) / (1 - wasteThen));
