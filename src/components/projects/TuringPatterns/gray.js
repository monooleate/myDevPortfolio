// The Gray–Scott reaction: U is fed in, V eats U and makes more V, V is removed.
// The page runs it on the graphics card; this is the same arithmetic in plain
// JavaScript for the tests, plus the presets.

export const DIFFUSION = { u: 0.21, v: 0.105 };
/** The area of the map: horizontal k (removal), vertical F (feed), top = high F. */
export const MAP = { k0: 0.03, k1: 0.07, f0: 0.006, f1: 0.08 };
export const mapPoint = (x, y) => ({ k: MAP.k0 + x * (MAP.k1 - MAP.k0), f: MAP.f1 - y * (MAP.f1 - MAP.f0) });
export const mapSpot = ({ k, f }) => ({ x: (k - MAP.k0) / (MAP.k1 - MAP.k0), y: (MAP.f1 - f) / (MAP.f1 - MAP.f0) });

export const PRESETS = [
  { id: 'zebra', f: 0.034, k: 0.0595, skin: 'zebra' },
  { id: 'leopard', f: 0.0345, k: 0.0635, skin: 'leopard' },
  { id: 'giraffe', f: 0.039, k: 0.058, skin: 'giraffe' },
  { id: 'cells', f: 0.029, k: 0.062, skin: 'cells' },
  { id: 'coral', f: 0.0545, k: 0.062, skin: 'coral' },
  { id: 'waves', f: 0.014, k: 0.045, skin: 'waves' },
];

/** One time step on a w × h torus; 9-point Laplacian (0.2 sides, 0.05 corners). */
export function step(u, v, w, h, { f, k }, dt = 1) {
  const nu = new Float64Array(u.length);
  const nv = new Float64Array(v.length);
  for (let y = 0; y < h; y++) {
    const up = ((y + h - 1) % h) * w;
    const mid = y * w;
    const down = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const l = (x + w - 1) % w;
      const r = (x + 1) % w;
      const lap = (a) => 0.2 * (a[mid + l] + a[mid + r] + a[up + x] + a[down + x])
        + 0.05 * (a[up + l] + a[up + r] + a[down + l] + a[down + r]) - a[mid + x];
      const i = mid + x;
      const eat = u[i] * v[i] * v[i];
      nu[i] = u[i] + dt * (DIFFUSION.u * 4 * lap(u) - eat + f * (1 - u[i]));
      nv[i] = v[i] + dt * (DIFFUSION.v * 4 * lap(v) + eat - (f + k) * v[i]);
    }
  }
  return [nu, nv];
}
