import test from 'node:test';
import assert from 'node:assert/strict';
import { MAP, PRESETS, mapPoint, mapSpot, step } from './gray.js';

const N = 64;
const seeded = () => {
  const u = new Float64Array(N * N).fill(1);
  const v = new Float64Array(N * N);
  for (let y = 26; y < 38; y++) for (let x = 26; x < 38; x++) { u[y * N + x] = 0.5; v[y * N + x] = 0.25 + ((x * 7 + y * 13) % 10) / 100; }
  return [u, v];
};

test('an untouched field stays empty', () => {
  let u = new Float64Array(N * N).fill(1);
  let v = new Float64Array(N * N);
  for (let i = 0; i < 20; i++) [u, v] = step(u, v, N, N, PRESETS[0]);
  assert.ok(u.every((a) => a === 1) && v.every((a) => a === 0));
});

test('a drop grows into a lasting, uneven pattern for the still presets', () => {
  for (const p of PRESETS.filter((q) => q.id !== 'waves')) {
    let [u, v] = seeded();
    for (let i = 0; i < 3000; i++) [u, v] = step(u, v, N, N, p);
    assert.ok(v.every((a) => a > -1e-9 && a < 1), p.id);
    assert.ok(Math.max(...v) - Math.min(...v) > 0.15, `${p.id} is flat`);
  }
});

test('map coordinates go there and back, and hold every preset', () => {
  for (const p of PRESETS) {
    const s = mapSpot(p);
    assert.ok(s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1);
    const q = mapPoint(s.x, s.y);
    assert.ok(Math.abs(q.k - p.k) < 1e-12 && Math.abs(q.f - p.f) < 1e-12);
  }
  assert.deepEqual(mapPoint(0, 0), { k: MAP.k0, f: MAP.f1 });
});
