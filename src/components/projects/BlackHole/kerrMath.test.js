import { test } from 'node:test';
import assert from 'node:assert/strict';
import { horizon, isco, traceEquatorialRay } from './kerrMath.js';

const close = (actual, expected, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} is not within ${tol} of ${expected}`);

test('horizon: 2M without spin, shrinks towards 1M at maximal spin', () => {
  close(horizon(0), 2);
  close(horizon(1), 1);
  close(horizon(0.6), 1.8);
});

test('isco: 6M without spin, 1M at maximal spin, monotonic in between', () => {
  close(isco(0), 6);
  close(isco(1), 1);
  close(isco(0.998), 1.2369706, 1e-4);
  let prev = isco(0);
  for (let a = 0.05; a < 1; a += 0.05) {
    const r = isco(a);
    assert.ok(r < prev, `isco should fall as spin rises (a=${a})`);
    assert.ok(r > horizon(a), `isco stays outside the horizon (a=${a})`);
    prev = r;
  }
});

test('non-spinning hole captures rays below the critical impact parameter √27', () => {
  const critical = Math.sqrt(27); // ≈ 5.196
  assert.equal(traceEquatorialRay(critical - 0.2, 0).caught, true);
  assert.equal(traceEquatorialRay(critical + 0.2, 0).caught, false);
  // symmetric without spin
  assert.equal(traceEquatorialRay(-(critical - 0.2), 0).caught, true);
  assert.equal(traceEquatorialRay(-(critical + 0.2), 0).caught, false);
});

test('spin shifts the capture zone: prograde rays pass closer than retrograde ones', () => {
  const a = 0.9;
  const edge = (sign) => {
    // smallest |b| (step 0.05) that still escapes on this side
    for (let b = 0.05; b < 9; b += 0.05) {
      if (!traceEquatorialRay(sign * b, a).caught) return b;
    }
    return Infinity;
  };
  const pro = edge(1);
  const retro = edge(-1);
  assert.ok(pro < Math.sqrt(27), `prograde edge ${pro} should be inside the a=0 value`);
  assert.ok(retro > Math.sqrt(27), `retrograde edge ${retro} should be outside the a=0 value`);
});

test('escaping rays are deflected towards the hole', () => {
  const { pts, caught } = traceEquatorialRay(7, 0);
  assert.equal(caught, false);
  const [r, p] = pts[pts.length - 1];
  // undeflected, the ray would keep y = 7; bending pulls it below that
  assert.ok(r * Math.sin(p) < 7);
});
