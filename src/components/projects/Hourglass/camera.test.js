import test from 'node:test';
import assert from 'node:assert/strict';
import { HOME, MOST, NECK, between, clampCamera, zoomAt } from './camera.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('zooming keeps the grain under the pointer in place', () => {
  const [dx, dy, unit] = [40, 90, 0.9];
  const b = zoomAt(NECK, 1.5, dx, dy, unit);
  near(NECK.cx + dx / (unit * NECK.k), b.cx + dx / (unit * b.k));
  near(NECK.cy + dy / (unit * NECK.k), b.cy + dy / (unit * b.k));
});

test('the view stays on the glass, and zooming out ends at the whole picture', () => {
  assert.deepEqual(clampCamera({ k: 0.2, cx: -900, cy: 5000 }), HOME);
  assert.equal(zoomAt(NECK, 1000, 0, 0, 1).k, MOST);
  assert.deepEqual(zoomAt({ ...NECK, cy: 700 }, 0.001, 30, 30, 1), HOME);
  assert.deepEqual(clampCamera(NECK), NECK);
});

test('a flight starts and ends where it should', () => {
  assert.deepEqual(between(HOME, NECK, 0), HOME);
  assert.deepEqual(between(HOME, NECK, 1), NECK);
  near(between(NECK, { ...NECK, cx: 300 }, 0.5).cx, (NECK.cx + 300) / 2);
});
