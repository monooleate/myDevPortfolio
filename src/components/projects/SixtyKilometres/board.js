// The last 40 cm: the piece of road that is lifted out and shown as a whole,
// and under it its last centimetre once more, enlarged. All sizes in CSS pixels.
import { THIS_YEAR, back } from './road.js';

export const CUT = 40e-5; // km
export const LENS = 1e-5; // km
export const AHEAD_OF_CUT = 1.5; // the car stops at this many times the cut

const place = (whole) => ([id, years]) => ({ id, years, km: back(years), at: 1 - back(years) / whole });
export const LONG = [['hand', 67800], ['picture', 51200], ['neander', 40000], ['ice', 21000], ['farming', 12000], ['writing', THIS_YEAR + 3400]].map(place(CUT));
export const SHORT = [['one', THIS_YEAR], ['crown', THIS_YEAR - 1000], ['print', THIS_YEAR - 1450], ['steam', THIS_YEAR - 1776], ['lifetime', 80]].map(place(LENS));

export const LABEL = 40; // height of a label
const GAP = 7;
/** Puts the labels in rows so that none covers another; row 0 is next to the strip. */
export function rowsOf(list, x0, x1, w, narrow) {
  const rows = [];
  const done = [];
  for (const m of [...list].sort((a, b) => b.at - a.at)) {
    const x = x0 + m.at * (x1 - x0);
    const wide = Math.max(m.text.length, m.size.length) * (narrow ? 7.3 : 7.9) + 12;
    for (let row = 0; ; row++) {
      const left = Math.max(6, Math.min(x - wide / 2, w - 6 - wide, (rows[row] ?? Infinity) - GAP - wide));
      // the line down to the strip has to start under the label
      const fits = left + wide <= (rows[row] ?? Infinity) - GAP + 0.01 && x >= left + 3 && x <= left + wide - 3;
      if (!fits && row < 6) continue;
      rows[row] = left;
      done.push({ ...m, x, left, wide, row });
      break;
    }
  }
  return { rows: rows.length, marks: done.reverse() };
}

/** Where the two strips and their labels are in a scene of w × h. */
export function boardOf(w, h, long, short) {
  const wide = w >= 1024;
  const narrow = w < 640;
  const pad = wide ? Math.max(40, (w - 1240) / 2 + 40) : Math.max(16, w * 0.04);
  const x0 = pad;
  const x1 = w - pad;
  const up = rowsOf(long, x0, x1, w, narrow);
  const down = rowsOf(short, x0, x1, w, narrow);
  const number = Math.min(104, Math.max(50, w * 0.074));
  const top = (wide ? 148 : 252) + number; // under the words
  const rest = Math.max(96, h - 10 - top - (up.rows + down.rows) * LABEL - 2 * GAP);
  const tall = Math.min(124, rest * 0.42);
  const wedge = Math.min(58, rest * 0.2);
  const tall2 = Math.min(104, rest * 0.38);
  const y0 = top + Math.max(0, rest - tall - wedge - tall2) * 0.45 + up.rows * LABEL + GAP;
  const y2 = y0 + tall + wedge;
  return { x0, x1, y0, y1: y0 + tall, y2, y3: y2 + tall2, up: up.marks, down: down.marks, narrow };
}

// ---- the piece of road on its way from the ground to the wall ----
const C = 1 / Math.sqrt(3);
const turn = (v, a) => { // round the axis (1,1,1): a third of a turn takes "ahead" to "right" and "right" to "down"
  const c = Math.cos(a);
  const s = Math.sin(a) * C;
  const d = ((v[0] + v[1] + v[2]) * (1 - c)) / 3;
  return [v[0] * c + (v[2] - v[1]) * s + d, v[1] * c + (v[0] - v[2]) * s + d, v[2] * c + (v[1] - v[0]) * s + d];
};
const mix = (a, b, t) => a + (b - a) * t;

/** Matrix from (along 0..1, across -1..1, 1) to the screen; t = 0 on the road, 1 on the wall. */
export function poseOf(t, view, box, reach, slope = 0) {
  const { cx, hz, rw, fall } = view;
  const near = reach * (1 - 1 / AHEAD_OF_CUT);
  const len = reach - near;
  const Z = (rw * len) / (box.x1 - box.x0);
  const from = [slope * (near + len / 2), fall / rw, near + len / 2];
  const to = [(((box.x0 + box.x1) / 2 - cx) * Z) / rw, (((box.y0 + box.y1) / 2 - hz) * Z) / rw, Z];
  const mid = from.map((v, i) => mix(v, to[i], t));
  mid[1] -= Math.sin(Math.PI * t) * 1.1;
  const L = turn([slope * (1 - t), 0, 1], (t * 2 * Math.PI) / 3).map((v) => v * len);
  const half = mix(1, ((box.y1 - box.y0) / 2) * (Z / rw), t);
  const W = turn([1, 0, 0], (t * 2 * Math.PI) / 3).map((v) => v * half);
  const O = mid.map((v, i) => v - L[i] / 2);
  const row = (i, c) => [L, W, O].map((v) => rw * v[i] + c * v[2]);
  return [row(0, cx), row(1, hz), [L[2], W[2], O[2]]];
}
export const project = (m, u, v) => {
  const [x, y, z] = m.map((r) => r[0] * u + r[1] * v + r[2]);
  return [x / z, y / z, z];
};
export function inverse([[a, b, c], [d, e, f], [g, h, i]]) {
  const A = e * i - f * h;
  const B = f * g - d * i;
  const D = d * h - e * g;
  const k = 1 / (a * A + b * B + c * D);
  return [[A, c * h - b * i, b * f - c * e], [B, a * i - c * g, c * d - a * f], [D, b * g - a * h, a * e - b * d]].map((r) => r.map((v) => v * k));
}
