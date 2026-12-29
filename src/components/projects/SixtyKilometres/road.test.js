import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGE, END, FUTURE, KM, LINE, PAST, POINTS, SMALLEST, TOWNS, atOf, back, bendAt, inUnit, kmAt, sideAt, stationAt, depthOf } from './road.js';

const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('the well known lengths', () => {
  near(back(4.54e9), 19.76, 0.01);
  near(back(66e6) * 1000, 287, 1);
  near(back(1e6) * 1000, 4.35, 0.01);
  near(back(80) * 1e6, 0.35, 0.01);
  near(back(1e6, 5.5) * 1e5, 40, 0.2); // the 40 cm of the first idea belongs to 5.5 km
});

test('the journey only goes forward and can be turned round', () => {
  let last = -1;
  for (let at = 0; at <= 2.0001; at += 0.001) {
    const km = kmAt(Math.min(2, at));
    assert.ok(km >= last, `back at ${at}`);
    last = km;
  }
  near(kmAt(1), KM, SMALLEST * 1.01);
  near(kmAt(2), END, 1e-9);
  for (const at of [0.03, 0.2, 0.49, 0.6, 0.9, 1.1, 1.5, 1.95]) near(atOf(kmAt(at)), at, 1e-6);
});

test('stations and towns are in order', () => {
  for (const list of [PAST, FUTURE, TOWNS]) list.forEach((s, i) => assert.ok(!i || s.km > list[i - 1].km, s.id ?? s.name));
  assert.equal(stationAt(0, false).id, 'start');
  assert.equal(stationAt(42, false).id, 'water');
  assert.equal(stationAt(kmAt(1), false).id, 'lifetime');
  assert.equal(stationAt(END, true).id, 'balaton');
  assert.ok(PAST[0].years === AGE && FUTURE.at(-1).km < END);
});

test('the road is the real one: south-west, about 65 km as the crow flies', () => {
  const [x, y] = LINE.at(-1);
  assert.ok(x < 0 && y > 0);
  near(Math.hypot(x, y), 88, 8);
});

test('bends start at the car and stay finite', () => {
  for (let km = 0; km <= END; km += 0.37) for (const scale of [7, 250]) {
    const bend = bendAt(km, scale);
    assert.equal(bend.length, POINTS);
    assert.equal(bend[0], 0);
    assert.ok(bend.every(Number.isFinite));
    near(sideAt(bend, depthOf(20)), bend[20], 1e-3);
    assert.ok(Math.abs(sideAt(bend, 1.5)) < 1.2, `jump at ${km}: ${sideAt(bend, 1.5)}`);
  }
});

test('units', () => {
  assert.deepEqual([19.76, 0.287, 0.0013, 0.00028, 0.0000226, 0.00000035, 3e-8].map((k) => inUnit(k).unit), ['km', 'm', 'm', 'cm', 'cm', 'mm', 'µm']);
});
