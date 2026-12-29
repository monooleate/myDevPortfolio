// Where we look at the glass from: k = how many times closer than the whole
// picture, cx and cy = the cell in the middle.

import { GLASS } from './sand.js';

export const HOME = { k: 1, cx: GLASS.x + 0.5, cy: GLASS.neck };
export const NECK = { k: 6, cx: GLASS.x + 0.5, cy: GLASS.neck - 42 };
export const MOST = 16;

/** Never further than the whole picture, and never past the edge of the glass. */
export function clampCamera({ k, cx, cy }) {
  const near = Math.min(MOST, Math.max(1, k));
  const room = 1 - 1 / near;
  const keep = (v, mid, half) => Math.min(mid + half * room, Math.max(mid - half * room, v));
  return { k: near, cx: keep(cx, HOME.cx, GLASS.half), cy: keep(cy, HOME.cy, GLASS.bulb) };
}

/** Zoom by a factor so that the cell under (dx, dy) stays there. dx, dy: screen px from the middle, unit: px per cell at k = 1. */
export function zoomAt(camera, factor, dx, dy, unit) {
  const k = Math.min(MOST, Math.max(1, camera.k * factor));
  const shift = (1 / camera.k - 1 / k) / unit;
  return clampCamera({ k, cx: camera.cx + dx * shift, cy: camera.cy + dy * shift });
}

/** Between two views, t = 0…1. The point we fly to moves straight across the screen. */
export function between(a, b, t) {
  const e = t * t * (3 - 2 * t);
  const k = a.k * (b.k / a.k) ** e;
  const s = Math.abs(b.k / a.k - 1) < 0.01 ? e : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k);
  return t >= 1 ? { ...b } : { k, cx: a.cx + (b.cx - a.cx) * s, cy: a.cy + (b.cy - a.cy) * s };
}
