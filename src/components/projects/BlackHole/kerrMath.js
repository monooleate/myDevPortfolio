// Pure Kerr-geometry helpers for the black hole page. No DOM, no three.js,
// so they are unit-testable (kerrMath.test.js, run with `npm test`).
// Units: G = c = M = 1; `a` is the spin, 0 ≤ a < 1.

// Outer event horizon radius.
export const horizon = (a) => 1 + Math.sqrt(1 - a * a);

// Innermost stable circular orbit (prograde), Bardeen–Press–Teukolsky 1972.
export const isco = (a) => {
  const c = Math.cbrt;
  const z = 1 + c(1 - a * a) * (c(1 + a) + c(1 - a));
  const y = Math.sqrt(3 * a * a + z * z);
  return 3 + y - Math.sqrt((3 - z) * (3 + z + 2 * y));
};

// One light ray in the equatorial plane (q = 0), seen from above the pole.
// It starts at x = 11, height b, travelling towards −x, so its angular
// momentum is b. Returns the polyline as [r, phi] pairs and whether the ray
// was captured by the hole.
export function traceEquatorialRay(b, a) {
  const C = (b - a) ** 2;
  const k = a * a - b * b;
  const f = (w) => k * w + 3 * C * w * w;
  const X = 11;
  const r = Math.hypot(X, b);
  let p = Math.atan2(b, X);
  let w = 1 / r;
  let v = Math.sqrt(Math.max(0, 1 + k * w * w + 2 * C * w ** 3));
  const pts = [[r, p]];
  const h = 0.03 / Math.sqrt(b * b + a * a + 1);
  const wh = 1 / horizon(a);
  for (let i = 0; i < 4000; i++) {
    // fourth-order Runge–Kutta–Nyström step for w'' = f(w)
    const k1 = f(w);
    const k2 = f(w + (h / 2) * v + ((h * h) / 8) * k1);
    const k3 = f(w + h * v + ((h * h) / 2) * k2);
    const m = w + (h / 2) * v + ((h * h) / 8) * k1;
    p += h * (b + (a * (2 * m - a * b * m * m)) / (1 - 2 * m + a * a * m * m));
    w += h * v + ((h * h) / 6) * (k1 + 2 * k2);
    v += (h / 6) * (k1 + 4 * k2 + k3);
    if (w >= wh * 0.995) return { pts, caught: true };
    if (w < 1 / 16) return { pts, caught: false };
    pts.push([1 / w, p]);
  }
  return { pts, caught: true };
}
