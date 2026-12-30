import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGE, END, FUTURE, KM, LINE, PAST, POINTS, REST, TOWNS, VIEW, atOf, back, bendAt, foldOf, inUnit, kmAt, sideAt, stationAt, depthOf, wayTo, ahead, drive, scaleAt } from './road.js';
import { readFileSync } from 'node:fs';
import { SOURCES, STOPS, around, placeOf } from './stops.js';
import { CUT, LENS, LONG, SHORT, boardOf, inverse, poseOf, project } from './board.js';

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
  near(KM - kmAt(1), REST, 1e-9);
  near(kmAt(2), END, 1e-9);
  for (const at of [0.03, 0.2, 0.49, 0.6, 0.89, 0.91, 1.1, 1.5, 1.95]) near(atOf(kmAt(at)), at, 1e-6);
});

test('stations and towns are in order', () => {
  for (const list of [PAST, FUTURE, TOWNS]) list.forEach((s, i) => assert.ok(!i || s.km > list[i - 1].km, s.id ?? s.name));
  assert.equal(stationAt(0, false).id, 'start');
  assert.equal(stationAt(42, false).id, 'water');
  assert.equal(stationAt(kmAt(1), false).id, 'sapiens');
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

test('the last piece: the car stands still, then the piece opens', () => {
  assert.equal(foldOf(0.9), 0);
  assert.equal(foldOf(1), 1);
  assert.equal(foldOf(1.2), 0);
  assert.equal(kmAt(0.95), kmAt(1));
  for (const [list, whole] of [[LONG, CUT], [SHORT, LENS]]) list.forEach((m, i) => assert.ok(m.at > 0 && m.at < 1 && (!i || m.at > list[i - 1].at) && m.km < whole, m.id));
});

test('labels stay in the scene, off each other and over their place', () => {
  for (const [w, h] of [[320, 570], [360, 570], [390, 620], [768, 700], [1024, 480], [1366, 480], [1024, 520], [1366, 530], [1440, 690], [2560, 1200]]) {
    const named = (m) => ({ ...m, text: m.id === 'neander' ? 'utolsó neandervölgyi' : m.id === 'one' ? 'időszámítás kezdete' : 'földművelés', size: '0,35 mm' });
    const box = boardOf(w, h, LONG.map(named), [...SHORT, { id: 'you', km: back(41), at: 1 - back(41) / LENS }].map(named));
    assert.ok(box.y3 > box.y2 && box.y2 > box.y1 && box.y1 > box.y0);
    for (const list of [box.up, box.down]) list.forEach((a, i) => {
      assert.ok(a.left >= 0 && a.left + a.wide <= w, `${a.id} out at ${w}`);
      assert.ok(a.x >= a.left && a.x <= a.left + a.wide, `${a.id} away from its place at ${w}`);
      for (const b of list.slice(i + 1)) assert.ok(a.row !== b.row || a.left + a.wide < b.left || b.left + b.wide < a.left, `${a.id} on ${b.id} at ${w}`);
    });
  }
});

test('the piece leaves from the road and arrives in its frame', () => {
  const view = { cx: 800, hz: 380, rw: 430, fall: 340 };
  const box = boardOf(1440, 690, [], []);
  const start = poseOf(0, view, box, VIEW);
  const [x, y, z] = project(start, 1, 1); // the right edge of the road at today
  near(z, VIEW, 1e-9);
  near(x, 800 + 430 / VIEW, 1e-6);
  near(y, 380 + 340 / VIEW, 1e-6);
  const end = poseOf(1, view, box, VIEW);
  for (const [u, v, X, Y] of [[0, -1, box.x0, box.y0], [1, 1, box.x1, box.y1]]) {
    const p = project(end, u, v);
    near(p[0], X, 1e-6);
    near(p[1], Y, 1e-6);
  }
  for (let t = 0; t <= 1; t += 0.05) {
    const m = poseOf(t, view, box, VIEW);
    for (const u of [0, 1]) for (const v of [-1, 1]) {
      const p = project(m, u, v);
      assert.ok(p[2] > 0.5, `behind the car at ${t}`);
      const back2 = project(inverse(m), p[0], p[1]);
      near(back2[0], u, 1e-6);
      near(back2[1], v, 1e-6);
    }
  }
});

test('one can step through every stop, there and back', () => {
  STOPS.forEach((s, i) => {
    assert.ok(!i || s.km > STOPS[i - 1].km || (s.id === 'next' && s.km === KM), s.id);
    const { prev, next } = around(s.id, 0, s.ahead);
    assert.equal(prev, STOPS[i - 1]);
    assert.equal(next, STOPS[i + 1]);
    const at = placeOf(s);
    assert.ok(s.ahead ? at > 1 && at <= 2 : at >= 0 && at <= 1, s.id);
    if (s.board) assert.equal(foldOf(at), 1, s.id);
    else {
      assert.equal(foldOf(at), 0, s.id);
      if (s.id !== 'rocks') assert.equal(stationAt(kmAt(at) + 1e-9, s.ahead).id, s.id);
    }
  });
  assert.equal(new Set(STOPS.map((s) => s.id)).size, STOPS.length);
  for (const s of [...PAST, ...FUTURE, ...LONG, ...SHORT]) assert.ok(STOPS.some((x) => x.id === s.id), s.id);
  const whole = around('board', KM - CUT, false);
  assert.deepEqual([whole.prev.id, whole.next.id], ['sapiens', 'hand']);
  assert.equal(around('you', KM - back(41), false).next.id, 'next');
});

test('every stop is told in both languages and names its source', () => {
  for (const lang of ['hu', 'en']) {
    const texts = JSON.parse(readFileSync(new URL(`../../../lang/${lang}.json`, import.meta.url), 'utf8'));
    for (const { id } of STOPS) for (const key of [`skS_${id}`, `skT_${id}`, `skN_${id}`]) assert.ok(texts[key], `${lang} ${key}`);
  }
  for (const { id } of STOPS) assert.ok(SOURCES[id]?.every(([name, href]) => name && href.startsWith('https://')), id);
});

test('the stone of today stands on the road and only comes nearer', () => {
  for (const base of [7, 250]) {
    for (const km of [0.5, 40, 57.4, 59.2, 59.95, 59.9995, 60, 60.0003, 60.4, 90]) for (const way of [0.3, 5, 17.5, 60]) {
      near(wayTo(km, ahead(km, way, base), base), way, 1e-6);
      near(wayTo(km, km + 1e-9, base) / 1e-9, scaleAt(km, base), scaleAt(km, base) * 0.01);
    }
    near(wayTo(KM - REST, KM, base), VIEW, 1e-6);
  }
  let last = Infinity;
  let pace = Infinity;
  for (let at = 0.6; at <= 0.9201; at += 0.002) { // the film: ever nearer, and in the end ever slower
    const way = wayTo(kmAt(at), KM, 7);
    assert.ok(way <= last + 1e-9, `the stone goes back at ${at}`);
    if (at > 0.77) assert.ok(last - way <= pace + 1e-9, `faster again at ${at}`);
    pace = last - way;
    last = way;
  }
  near(last, VIEW, 1e-6);
});

test('at a real pace the car stops softly before the last piece', () => {
  for (const kmh of [5, 18, 80]) {
    let km = 59.9;
    let top = 0;
    let before = 0;
    let s = 0;
    for (; km < KM - REST && s < 300; s += 1 / 60) {
      const next = drive(km, kmh, 1 / 60, 250);
      assert.ok(next > km);
      before = wayTo(km, next, 250) * 60;
      top = Math.max(top, before);
      km = next;
    }
    near(km, KM - REST, 1e-12);
    assert.ok(top <= 6.01 && before < 0.4, `${kmh}: ${top}, ${before}`);
    assert.ok(s < 300);
  }
  near(drive(70, 80, 1, 250), 70 + 80 / 3600, 1e-12);
});
