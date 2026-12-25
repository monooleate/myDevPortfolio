import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRing, evenGap, evenSpeed, growthRate, idm, CAR, DT, RING } from './idm.js';

const KMH = 3.6;
const P = { v0: 40 / KMH, T: 1, a: 0.6 };
const run = (ring, seconds, each) => {
  for (let i = 0; i < seconds / DT; i++) {
    ring.step();
    each?.(ring);
  }
};
const slowest = (ring) => Math.min(...ring.cars.map((c) => c.v));
const average = (ring, seconds) => {
  let sum = 0;
  let k = 0;
  run(ring, seconds, () => { sum += ring.meanSpeed(); k++; });
  return sum / k;
};

test('idm: full throttle on an empty road, none at the desired speed, hard braking when close', () => {
  assert.ok(Math.abs(idm(1e6, 0, 0, P) - P.a) < 1e-6);
  assert.ok(Math.abs(idm(1e6, P.v0, P.v0, P)) < 1e-6);
  assert.ok(idm(3, 10, 0, P) < -5);
});

test('even flow is an equilibrium and slows down as the road fills up', () => {
  let prev = Infinity;
  for (let n = 6; n <= 32; n++) {
    const v = evenSpeed(n, P);
    assert.ok(Math.abs(idm(evenGap(n), v, v, P)) < 1e-6);
    assert.ok(v < prev);
    prev = v;
  }
});

test('growth rate matches the simulation of a small ripple', () => {
  const n = 22;
  const ring = createRing(n, P, { noise: 0 });
  // excite every wavelength a little, then compare the growth between two late moments
  ring.cars[0].v -= 0.001;
  const spread = () => {
    const v = ring.meanSpeed();
    return Math.sqrt(ring.cars.reduce((s, c) => s + (c.v - v) ** 2, 0) / n);
  };
  run(ring, 80);
  const s0 = spread();
  run(ring, 60);
  const measured = Math.log(spread() / s0) / 60;
  const theory = growthRate(n, P);
  assert.ok(theory > 0);
  assert.ok(Math.abs(measured - theory) < 0.1 * theory, `measured ${measured}, theory ${theory}`);
});

test('long waves follow the textbook criterion: unstable when fs > (fv² − fl²) / 2', () => {
  // sparse and dense road on the two sides of the threshold
  assert.ok(growthRate(12, P) < 0);
  assert.ok(growthRate(22, P) > 0);
  assert.ok(growthRate(22, { ...P, a: 2 }) < growthRate(22, P));
});

test('dense road: a jam forms by itself, travels backwards and costs speed', () => {
  const ring = createRing(22, P);
  let stop = null;
  run(ring, 300, (r) => { if (stop === null && slowest(r) < 0.1) stop = r.t; });
  assert.ok(stop > 30 && stop < 200, `first stop at ${stop} s`);
  assert.ok(average(ring, 200) < 0.7 * evenSpeed(22, P));

  // follow the place where the cars stand still
  const place = () => {
    let x = 0;
    let y = 0;
    for (const c of ring.cars) {
      const w = Math.exp(-c.v * 2);
      x += w * Math.cos((2 * Math.PI * c.x) / RING);
      y += w * Math.sin((2 * Math.PI * c.x) / RING);
    }
    return (Math.atan2(y, x) * RING) / (2 * Math.PI);
  };
  let prev = place();
  let moved = 0;
  run(ring, 120, () => {
    const now = place();
    moved += ((now - prev + 1.5 * RING) % RING) - RING / 2;
    prev = now;
  });
  const kmh = (moved / 120) * KMH;
  assert.ok(kmh < -5 && kmh > -20, `jam moves at ${kmh} km/h`);
});

test('16 cars: smooth if left alone, but one tap on the brake starts a lasting jam', () => {
  for (const tap of [false, true]) {
    const ring = createRing(16, P);
    run(ring, 60);
    if (tap) ring.tapBrake(ring.cars[0].id);
    run(ring, 600);
    let low = Infinity;
    run(ring, 120, (r) => { low = Math.min(low, slowest(r)); });
    if (tap) assert.ok(low < 0.5, `slowest after the tap: ${low} m/s`);
    else assert.ok(low > 0.8 * evenSpeed(16, P), `slowest without a tap: ${low} m/s`);
  }
});

test('sparse road: the flow stays smooth', () => {
  const ring = createRing(12, P);
  run(ring, 400);
  assert.ok(slowest(ring) > 0.9 * evenSpeed(12, P));
});

test('one smart car dissolves the jam', () => {
  const ring = createRing(22, P);
  run(ring, 300);
  const jammed = average(ring, 120);
  ring.smart = true;
  run(ring, 240);
  let low = Infinity;
  run(ring, 120, (r) => { low = Math.min(low, slowest(r)); });
  assert.ok(low > 1, `slowest car ${low} m/s`);
  assert.ok(average(ring, 120) > 1.3 * jammed);
});

test('no collisions, whatever the settings, taps and car count changes', () => {
  for (const v0 of [20, 40, 60]) for (const T of [0.6, 2]) for (const a of [0.3, 2]) {
    const ring = createRing(8, { v0: v0 / KMH, T, a });
    for (const n of [32, 6, 20, 32, 25]) {
      ring.setCount(n);
      assert.equal(ring.cars.length, n);
      ring.tapBrake(ring.cars[3].id);
      ring.smart = !ring.smart;
      run(ring, 60, (r) => {
        for (let i = 0; i < n; i++) assert.ok(r.gap(i) > 0 && r.gap(i) < RING - CAR, `gap ${r.gap(i)} at n=${n}, v0=${v0}, T=${T}, a=${a}`);
      });
    }
  }
});
