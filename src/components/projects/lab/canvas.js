// Small helpers for the 2D canvases of the lab pages.

/** Matches the bitmap to the element; everything is then drawn in CSS pixels. */
export function fit(canvas, clear = true) {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const W = Math.round(w * d);
  const H = Math.round(h * d);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const g = canvas.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  if (clear) g.clearRect(0, 0, w, h);
  return { g, w, h, d };
}

export const FONT = 'Inter, system-ui, sans-serif';

/** Axis ticks at round values, about `count` of them. */
export function ticks(max, count = 5) {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((s) => s * mag >= raw) * mag;
  const list = [];
  for (let v = 0; v <= max + 1e-9; v += step) list.push(Math.round(v / step) * step);
  return list;
}

/** Axes with grid lines; returns the scales. `box` is the plot area. */
export function axes(g, { w, h, x, y, ink, grid, left = 40, bottom = 26, top = 12, right = 10, fx = String, fy = String }) {
  const X = (v) => left + ((v - x[0]) / (x[1] - x[0])) * (w - left - right);
  const Y = (v) => h - bottom - ((v - y[0]) / (y[1] - y[0])) * (h - bottom - top);
  g.font = `12px ${FONT}`;
  g.lineWidth = 1;
  g.strokeStyle = grid;
  g.fillStyle = ink;
  g.textBaseline = 'middle';
  g.textAlign = 'right';
  for (const v of ticks(y[1] - y[0], Math.max(2, Math.round(h / 60)))) {
    g.beginPath();
    g.moveTo(left, Y(y[0] + v));
    g.lineTo(w - right, Y(y[0] + v));
    g.stroke();
    g.fillText(fy(y[0] + v), left - 7, Y(y[0] + v));
  }
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const v of ticks(x[1] - x[0], Math.max(2, Math.round(w / 90)))) g.fillText(fx(x[0] + v), Math.min(w - 12, X(x[0] + v)), h - 7);
  return { X, Y };
}

export function curve(g, points, colour, width = 2, dash = []) {
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineJoin = 'round';
  g.setLineDash(dash);
  g.stroke();
  g.setLineDash([]);
}

export function dot(g, x, y, r, fill, ring) {
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fillStyle = fill;
  g.fill();
  if (ring) {
    g.lineWidth = 2.5;
    g.strokeStyle = ring;
    g.stroke();
  }
}
