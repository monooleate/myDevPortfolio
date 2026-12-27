// Metronomes on a board that can roll sideways (Pantaleone, 2002). Time is
// counted in units where a small swing takes 2π. Every bob that accelerates one
// way pushes the board the other way, and the board pushes all the others.

import { createRandom } from '../lab/random.js';

export const SWING = 0.39; // rad, the angle at which the spring just makes up for friction
const PUSH = 0.01; // strength of the escapement
export const DT = 0.05;

export function createBoard({ n = 30, coupling = 0.3, spread = 0.0003, seed = 1 } = {}) {
  const random = createRandom(seed);
  const board = { n, coupling, t: 0, shift: 0, angle: new Float64Array(n), speed: new Float64Array(n), pull: new Float64Array(n), offset: new Float64Array(n) };
  const { angle, speed, pull, offset } = board;
  board.spread = (s) => {
    for (let i = 0; i < n; i++) pull[i] = 1 + offset[i] * s;
  };
  board.scatter = () => {
    for (let i = 0; i < n; i++) {
      const phase = 2 * Math.PI * random();
      const size = 2 * SWING * (0.8 + 0.4 * random());
      angle[i] = size * Math.cos(phase);
      speed[i] = -size * Math.sin(phase);
    }
  };
  for (let i = 0; i < n; i++) offset[i] = Math.max(-2, Math.min(2, random.normal()));
  board.spread(spread);
  board.scatter();

  const slope = (a, w, dA, dW) => {
    const k = board.coupling / n;
    let top = 0;
    let bottom = 1;
    for (let i = 0; i < n; i++) {
      const s = Math.sin(a[i]);
      const c = Math.cos(a[i]);
      const own = -pull[i] * s - PUSH * ((a[i] / SWING) ** 2 - 1) * w[i];
      dW[i] = own;
      top += c * own - s * w[i] * w[i];
      bottom -= k * c * c;
      dA[i] = w[i];
    }
    const push = k * (top / bottom); // the board's own acceleration, shared by all
    for (let i = 0; i < n; i++) dW[i] += Math.cos(a[i]) * push;
  };
  const buf = Array.from({ length: 10 }, () => new Float64Array(n));
  board.step = () => {
    const [a1, w1, a2, w2, a3, w3, a4, w4, ta, tw] = buf;
    const go = (da, dw, h) => {
      for (let i = 0; i < n; i++) {
        ta[i] = angle[i] + da[i] * h;
        tw[i] = speed[i] + dw[i] * h;
      }
    };
    slope(angle, speed, a1, w1);
    go(a1, w1, DT / 2);
    slope(ta, tw, a2, w2);
    go(a2, w2, DT / 2);
    slope(ta, tw, a3, w3);
    go(a3, w3, DT);
    slope(ta, tw, a4, w4);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      angle[i] += (DT / 6) * (a1[i] + 2 * a2[i] + 2 * a3[i] + a4[i]);
      speed[i] += (DT / 6) * (w1[i] + 2 * w2[i] + 2 * w3[i] + w4[i]);
      sum += Math.sin(angle[i]);
    }
    board.shift = board.coupling ? -sum / n : 0; // −1..1, times the coupling = real travel
    board.t += DT;
  };
  return board;
}

/** Position in the cycle, 0..2π, and how well the cycles agree (0 none, 1 perfect). */
export const phase = (board, i) => Math.atan2(-board.speed[i], board.angle[i]);
export function order(board) {
  let x = 0;
  let y = 0;
  for (let i = 0; i < board.n; i++) {
    const p = phase(board, i);
    x += Math.cos(p);
    y += Math.sin(p);
  }
  return { r: Math.hypot(x, y) / board.n, at: Math.atan2(y, x) };
}
