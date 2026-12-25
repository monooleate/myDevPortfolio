// The two 2D charts below the live view: car paths in space and time, and the
// stability map from the linear theory.

import { RING, growthRate } from './idm.js';
import { SPAN } from './recorder.js';
import { css, speedColour } from './colours.js';

function fit(canvas) {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * d);
  const h = Math.round(canvas.clientHeight * d);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  return { g, w, h, d };
}

/** Time runs to the right (now at the right edge), the road runs upwards. */
export function drawPaths(canvas, ring, rec, dark) {
  const { g, w, h, d } = fit(canvas);
  if (!w || !h) return;
  const X = (t) => w - ((ring.t - t) / SPAN) * w;
  const Y = (x) => h - (x / RING) * h;

  g.strokeStyle = dark ? '#ffffff14' : '#12161f1a';
  g.lineWidth = d;
  g.beginPath();
  for (let s = 30; s < SPAN; s += 30) {
    g.moveTo(w - (s / SPAN) * w, 0);
    g.lineTo(w - (s / SPAN) * w, h);
  }
  g.stroke();

  // one path per colour step keeps this cheap enough to redraw every frame
  const STEPS = 24;
  const paths = Array.from({ length: STEPS + 1 }, () => new Path2D());
  for (let i = 1; i < rec.samples.length; i++) {
    const a = rec.samples[i - 1];
    const b = rec.samples[i];
    const before = new Map(a.cars.map((c) => [c[0], c]));
    for (const [id, x, v] of b.cars) {
      const p = before.get(id);
      if (!p) continue;
      const line = paths[Math.min(STEPS, Math.round((v / ring.params.v0) * STEPS))];
      if (x < p[1] - RING / 2) { // passed the start line
        line.moveTo(X(a.t), Y(p[1]));
        line.lineTo(X(b.t), Y(x + RING));
        line.moveTo(X(a.t), Y(p[1] - RING));
        line.lineTo(X(b.t), Y(x));
      } else {
        line.moveTo(X(a.t), Y(p[1]));
        line.lineTo(X(b.t), Y(x));
      }
    }
  }
  g.lineWidth = 1.5 * d;
  g.lineCap = 'round';
  paths.forEach((line, i) => {
    g.strokeStyle = css(speedColour(i / STEPS, dark));
    g.stroke(line);
  });
}

export const MAP = { n0: 6, n1: 32, T0: 0.6, T1: 2 };
const ROWS = 57;

/** Colour: growth rate of a small ripple. Blue = it dies out, hot = a jam grows. */
export function drawMap(canvas, params, n, dark) {
  const ink = dark ? '#fff' : '#12161f';
  const { g, w, h, d } = fit(canvas);
  if (!w || !h) return;
  const cols = MAP.n1 - MAP.n0 + 1;
  const cw = w / cols;
  const ch = h / ROWS;
  const rate = [];
  for (let j = 0; j < ROWS; j++) {
    const T = MAP.T1 - ((j + 0.5) / ROWS) * (MAP.T1 - MAP.T0);
    rate.push(Array.from({ length: cols }, (_, i) => growthRate(MAP.n0 + i, { ...params, T })));
    for (let i = 0; i < cols; i++) {
      const r = rate[j][i];
      // full colour at 0.1 /s: the ripple doubles every 7 s
      const f = Math.min(1, r / 0.1);
      g.fillStyle = r <= 0 ? css(dark ? [24, 44, 92] : [150, 182, 246], 0.55 + Math.max(-0.35, r * 4)) : css(speedColour(0.45 - 0.45 * f, dark), 0.5 + 0.5 * f);
      const x0 = Math.round(i * cw);
      const y0 = Math.round(j * ch);
      g.fillRect(x0, y0, Math.round((i + 1) * cw) - x0, Math.round((j + 1) * ch) - y0);
    }
  }
  // the border between the two regions
  g.strokeStyle = ink;
  g.lineWidth = 2 * d;
  g.beginPath();
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < cols; i++) {
      const on = rate[j][i] > 0;
      if (i + 1 < cols && rate[j][i + 1] > 0 !== on) { g.moveTo((i + 1) * cw, j * ch); g.lineTo((i + 1) * cw, (j + 1) * ch); }
      if (j + 1 < ROWS && rate[j + 1][i] > 0 !== on) { g.moveTo(i * cw, (j + 1) * ch); g.lineTo((i + 1) * cw, (j + 1) * ch); }
    }
  }
  g.stroke();

  const x = (n - MAP.n0 + 0.5) * cw;
  const y = ((MAP.T1 - params.T) / (MAP.T1 - MAP.T0)) * h;
  g.beginPath();
  g.arc(x, Math.min(h - 9 * d, Math.max(9 * d, y)), 8 * d, 0, 2 * Math.PI);
  g.fillStyle = dark ? '#0a0d14' : '#fff';
  g.fill();
  g.lineWidth = 3 * d;
  g.strokeStyle = ink;
  g.stroke();
}

/** Fractions of the map (0..1 from the top left) to settings. */
export const mapSettings = (fx, fy) => ({
  n: Math.min(MAP.n1, Math.max(MAP.n0, MAP.n0 + Math.floor(fx * (MAP.n1 - MAP.n0 + 1)))),
  T: Math.min(MAP.T1, Math.max(MAP.T0, Math.round((MAP.T1 - fy * (MAP.T1 - MAP.T0)) * 20) / 20)),
});
