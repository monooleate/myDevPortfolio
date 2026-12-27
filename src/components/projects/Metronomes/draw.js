// The board with its metronomes, the circle of phases and the order over time.
import { axes, curve, dot, fit } from '../lab/canvas.js';
import { order, phase } from './metro.js';

export const LOOK = {
  light: { bg: '#eef0fb', board: '#c9a77c', edge: '#8f6d45', can: '#9aa3b8', body: '#2b2f4a', rod: '#4a5072', ink: '#17182b', soft: '#51557a', grid: '#d5d8ee', line: '#be185d', panel: '#fff', s: 72, l: 46 },
  dark: { bg: '#0e0c1c', board: '#7a5c3c', edge: '#46321e', can: '#59607a', body: '#2f335a', rod: '#b7bce0', ink: '#f2f2fd', soft: '#b0b2d6', grid: '#2a2848', line: '#f472b6', panel: '#1a1830', s: 90, l: 66 },
};
export const phaseColour = (p, c) => `hsl(${((p * 180) / Math.PI + 360) % 360} ${c.s}% ${c.l}%)`;
export const wheel = (dark) => {
  const c = dark ? LOOK.dark : LOOK.light;
  return `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => phaseColour((i / 12) * 2 * Math.PI, c)).join(', ')})`;
};

export function drawBoard(canvas, board, { dark, fixed }) {
  const c = dark ? LOOK.dark : LOOK.light;
  const { g, w, h } = fit(canvas);
  if (!w) return;
  const n = board.n;
  // the number of columns that gives the largest metronomes
  let best = { u: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const u = Math.min((w * 0.86) / (cols * 1.25), (h - 64) / (rows * 1.15 + 0.3));
    if (u > best.u) best = { u, cols, rows };
  }
  const { u, cols, rows } = best;
  const size = Math.min(u, 190);
  const pitch = Math.min(size * 1.5, (w * 0.86) / cols);
  const wide = cols * pitch + size * 0.3;
  const top = (h - 54 - (rows * size * 1.15 + size * 0.2)) / 2;
  const deep = rows * size * 1.15 + size * 0.2;
  const shift = board.shift * Math.min(70, w * 0.06);
  const x0 = (w - wide) / 2 + shift;

  // two cans under the board, or blocks when it is held still
  const canY = top + deep + 14;
  for (const side of [0.18, 0.82]) {
    const cx = (w - wide) / 2 + wide * side + shift / 2;
    if (fixed) {
      g.fillStyle = c.can;
      g.fillRect(cx - 18, canY, 36, 28);
      continue;
    }
    dot(g, cx, canY + 14, 14, c.can);
    const turn = shift / 14;
    g.strokeStyle = c.bg;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(cx - 10 * Math.cos(turn), canY + 14 - 10 * Math.sin(turn));
    g.lineTo(cx + 10 * Math.cos(turn), canY + 14 + 10 * Math.sin(turn));
    g.stroke();
  }
  g.fillStyle = c.edge;
  g.beginPath();
  g.roundRect(x0, top, wide, deep + 14, 12);
  g.fill();
  g.fillStyle = c.board;
  g.beginPath();
  g.roundRect(x0, top, wide, deep, 12);
  g.fill();

  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const x = x0 + wide / 2 + ((i % cols) - (inRow - 1) / 2) * pitch;
    const foot = top + (row + 1) * size * 1.15;
    const colour = phaseColour(phase(board, i), c);
    g.fillStyle = c.body;
    g.beginPath();
    g.moveTo(x - size * 0.3, foot);
    g.lineTo(x + size * 0.3, foot);
    g.lineTo(x + size * 0.12, foot - size * 0.82);
    g.lineTo(x - size * 0.12, foot - size * 0.82);
    g.closePath();
    g.fill();
    const a = board.angle[i];
    const px = x;
    const py = foot - size * 0.2;
    const tip = size * 0.82;
    g.strokeStyle = c.rod;
    g.lineWidth = Math.max(1.5, size * 0.03);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(px, py);
    g.lineTo(px + Math.sin(a) * tip, py - Math.cos(a) * tip);
    g.stroke();
    dot(g, px + Math.sin(a) * tip * 0.68, py - Math.cos(a) * tip * 0.68, size * 0.1, colour);
    dot(g, px, py, size * 0.035, c.rod);
  }
}

export function drawCircle(canvas, board, dark) {
  const c = dark ? LOOK.dark : LOOK.light;
  const { g, w, h } = fit(canvas);
  if (!w) return;
  const R = Math.min(w, h) / 2 - 16;
  const [x, y] = [w / 2, h / 2];
  g.strokeStyle = c.grid;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y, R, 0, 2 * Math.PI);
  g.stroke();
  const { r, at } = order(board);
  curve(g, [[x, y], [x + Math.cos(at) * R * r, y - Math.sin(at) * R * r]], c.line, 5);
  for (let i = 0; i < board.n; i++) {
    const p = phase(board, i);
    dot(g, x + Math.cos(p) * R, y - Math.sin(p) * R, 8, phaseColour(p, c), c.panel);
  }
}

export function drawOrder(canvas, list, span, dark) {
  const c = dark ? LOOK.dark : LOOK.light;
  const { g, w, h } = fit(canvas);
  if (!w) return;
  const last = list.length ? list[list.length - 1][0] : 0;
  const from = Math.max(0, last - span);
  const { X, Y } = axes(g, { w, h, x: [from, from + span], y: [0, 1], ink: c.soft, grid: c.grid, left: 44, fx: (v) => String(Math.round(v)), fy: (v) => `${Math.round(v * 100)}%` });
  curve(g, list.filter((p) => p[0] >= from).map(([t, r]) => [X(t), Y(r)]), c.line, 2.5);
}
