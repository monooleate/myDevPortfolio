// 2D canvas diagram: parallel light rays passing a spinning black hole in the
// equatorial plane, seen from above the pole. Works without WebGL.

import { horizon, traceEquatorialRay } from './kerrMath';

export function drawRayFan(canvas, spin, dark) {
  if (!canvas) return;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (!W || !H) return;
  canvas.width = W * d;
  canvas.height = H * d;
  const g = canvas.getContext('2d');
  g.scale(d, d);

  const s = W / 22;
  const cx = W / 2;
  const cy = H / 2;
  const a = spin;
  g.lineJoin = 'round';
  for (let y = -7.75; y <= 7.8; y += 0.5) {
    // a ray at height y travelling towards -x has angular momentum b = y
    const { pts, caught } = traceEquatorialRay(y, a);
    g.beginPath();
    pts.forEach(([r, p], i) => g[i ? 'lineTo' : 'moveTo'](cx + s * r * Math.cos(p), cy - s * r * Math.sin(p)));
    g.strokeStyle = caught ? (dark ? '#46557c' : '#9aa7c4') : (dark ? '#8db8ff' : '#2563eb');
    g.lineWidth = caught ? 1.2 : 1.6;
    g.stroke();
  }

  const R = horizon(a) * s;
  g.fillStyle = '#000';
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.fill();
  g.stroke();

  if (a > 0.01) { // rotation arrow
    const q = R * 0.58;
    const e = -1.2 - 3 * a;
    g.beginPath();
    g.arc(cx, cy, q, 0.4, e, true);
    g.stroke();
    const x = cx + q * Math.cos(e);
    const y = cy + q * Math.sin(e);
    const t = e - Math.PI / 2;
    g.beginPath();
    for (const o of [2.5, 0, -2.5]) {
      g.lineTo(x + (o ? 7 * Math.cos(t + o) : 0), y + (o ? 7 * Math.sin(t + o) : 0));
    }
    g.stroke();
  }
}
