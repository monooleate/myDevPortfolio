// The line seen from the side: a pile in front of every machine, and two charts.
import { FONT, axes, curve, dot, fit } from '../lab/canvas.js';
import { bestRate, randomRates } from './line.js';

export const LOOK = {
  light: { belt: '#c9cfcb', beltDark: '#8d9791', body: '#38433f', face: '#eef2ef', ink: '#18201d', soft: '#4d5a55', grid: '#d7ddd9', slow: '#d9480f', best: '#7c8a84', real: '#0b7285', stop: '#c92a2a', run: '#2f9e44', idle: '#adb5bd', panel: '#ffffff' },
  dark: { belt: '#39423e', beltDark: '#1f2623', body: '#5d6b65', face: '#1b2220', ink: '#f0f4f1', soft: '#a9b6b0', grid: '#2b3431', slow: '#ff8a3d', best: '#82908a', real: '#4fd1e0', stop: '#ff6b6b', run: '#69db7c', idle: '#b4bfba', panel: '#171d1b' },
};
// a piece turns from fresh yellow to deep red while it is inside the factory
const AGES = [[250, 204, 84], [245, 150, 60], [222, 84, 62], [150, 42, 72]];
const ageColour = (f) => {
  const x = Math.min(0.999, Math.max(0, f)) * (AGES.length - 1);
  const i = Math.floor(x);
  return `rgb(${AGES[i].map((v, k) => Math.round(v + (AGES[i + 1][k] - v) * (x - i))).join(',')})`;
};
export const AGE_SCALE = `linear-gradient(90deg, ${AGES.map((c) => `rgb(${c})`).join(', ')})`;

function round(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function createScene() {
  const seen = new Map(); // piece id -> where it is on the picture right now
  return function draw(canvas, line, { dark, names, dt, pace, slowest }) {
    const c = dark ? LOOK.dark : LOOK.light;
    const { g, w, h } = fit(canvas);
    if (!w) return;
    const n = line.stations.length;
    const pad = Math.min(24, w * 0.02);
    const cw = (w - 2 * pad) / (n + 0.25); // some room after the last machine
    const floor = h - 62;
    const mw = Math.min(110, cw * 0.5);
    const mh = Math.min(120, h * 0.34);
    const box = Math.max(6, Math.min(15, cw * 0.075));
    const gap = 1.5;
    const wide = Math.max(2, Math.floor((cw - mw - 6) / (box + gap)));
    const high = Math.floor((floor - 34) / (box + gap));
    const oldest = 3.5 * 3600;

    g.fillStyle = c.belt;
    round(g, 0, floor, w, 10, 0);
    g.fill();
    g.fillStyle = c.beltDark;
    const roll = (line.t * 0.8) % 18;
    for (let x = roll - 18; x < w; x += 18) g.fillRect(x, floor + 4, 9, 2);

    const target = new Map();
    line.stations.forEach((s, i) => {
      const right = pad + (i + 1) * cw;
      const mx = right - mw;
      s.queue.slice(0, wide * high).forEach((p, q) => {
        const col = q % wide;
        const row = Math.floor(q / wide);
        target.set(p.id, [mx - 4 - (col + 1) * (box + gap), floor - (row + 1) * (box + gap), p, 1]);
      });
      if (s.job) target.set(s.job.id, [mx + mw / 2 - box / 2, floor - box - 3, s.job, 1]);
    });
    // the closer the simulation is to real time, the slower the pieces travel
    const pull = 1 - Math.exp((-dt / 1000) * (5 + pace / 12));
    for (const [id, to] of target) if (!seen.has(id)) seen.set(id, { x: -box * 2, y: floor - box - 1, p: to[2] });
    for (const [id, at] of seen) {
      const to = target.get(id);
      const [tx, ty] = to ?? [w + 40, floor - box - 1];
      at.x += (tx - at.x) * pull;
      at.y += (ty - at.y) * pull;
      if (!to && (at.x > w || pace > 200)) seen.delete(id);
    }

    line.stations.forEach((s, i) => {
      const right = pad + (i + 1) * cw;
      const mx = right - mw;
      const top = floor - mh;
      const slow = i === slowest;
      const state = s.stopped > 0 ? c.stop : s.job ? c.run : c.idle;
      g.fillStyle = c.body;
      round(g, mx, top, mw, mh, 8);
      g.fill();
      if (slow) {
        g.lineWidth = 3;
        g.strokeStyle = c.slow;
        round(g, mx - 3, top - 3, mw + 6, mh + 6, 10);
        g.stroke();
      }
      g.fillStyle = c.face;
      round(g, mx + 7, floor - box - 16, mw - 14, box + 16, 4);
      g.fill();
      // progress of the piece inside
      const f = s.job ? 1 - Math.min(1, s.left / (s.cycle * (1 + line.cv))) : 0;
      g.fillStyle = c.belt;
      g.fillRect(mx + 10, top + 28, mw - 20, 5);
      g.fillStyle = state;
      g.fillRect(mx + 10, top + 28, (mw - 20) * f, 5);
      const tight = mw < 60;
      dot(g, mx + mw - (tight ? 10 : 15), top + 14, tight ? 4 : 5, state);
      g.fillStyle = '#ffffff';
      g.font = `600 12px ${FONT}`;
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(String(i + 1), mx + (tight ? 7 : 11), top + 14.5);
      g.textBaseline = 'alphabetic';
      g.fillStyle = slow ? c.slow : c.ink;
      g.font = `600 ${cw < 90 ? 11 : 14}px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(names[i], mx + mw / 2, floor + 30, cw - 4);
      if (s.queue.length > 2) {
        const rows = Math.min(high, Math.ceil(s.queue.length / wide));
        g.fillStyle = c.ink;
        g.fillText(String(s.queue.length), mx - 4 - (wide * (box + gap)) / 2, Math.max(16, floor - rows * (box + gap) - 8));
      }
    });
    for (const [, { x, y, p }] of seen) {
      g.fillStyle = ageColour((line.t - p.from) / oldest);
      round(g, x, y, box, box, Math.min(3, box / 4));
      g.fill();
    }
  };
}

/** Output and lead time against the number of pieces inside. */
export function drawCharts(rateCanvas, leadCanvas, { cycles, limit, now, dark, max = 40 }) {
  const c = dark ? LOOK.dark : LOOK.light;
  const random = randomRates(cycles, max);
  const list = Array.from({ length: max }, (_, i) => i + 1);
  const lead = (rate, n) => (n / rate) * 60; // minutes
  const top = (3600 / Math.max(...cycles)) * 1.12;
  const charts = [
    [rateCanvas, top, (n) => bestRate(cycles, n), (n) => random[n - 1], now?.rate],
    [leadCanvas, lead(random[max - 1], max) * 1.05, (n) => lead(bestRate(cycles, n), n), (n) => lead(random[n - 1], n), now ? now.lead / 60 : null],
  ];
  for (const [canvas, yMax, best, real, mine] of charts) {
    const { g, w, h } = fit(canvas);
    if (!w) continue;
    const { X, Y } = axes(g, { w, h, x: [0, max], y: [0, yMax], ink: c.soft, grid: c.grid });
    curve(g, list.map((n) => [X(n), Y(best(n))]), c.best, 2, [6, 5]);
    curve(g, list.map((n) => [X(n), Y(real(n))]), c.real, 2.5);
    if (mine && limit <= max) dot(g, X(limit), Y(Math.min(yMax, mine)), 7, c.slow, c.panel);
  }
}
