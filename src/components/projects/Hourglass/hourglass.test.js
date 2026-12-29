import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BENCHMARKS, ERAS, GRAIN, PER_SECOND, inYear, whenBorn, whenDead, younger, yearOf } from './people.js';
import { GLASS, createSand, findTop, halfWidth } from './sand.js';

const near = (a, b, rel) => assert.ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-6, `${a} is not near ${b}`);

test('every benchmark of the source comes back', () => {
  for (const [year, alive, born] of BENCHMARKS) {
    const s = inYear(year);
    near(s.born, born, 1e-9);
    near(s.alive, alive, 1e-9);
  }
});

test('year -> births -> year is the same year, and the dead only grow', () => {
  let last = -1;
  for (const year of [-150000, -60000, -20000, -3000, -500, 400, 1300, 1700, 1800, 1914, 1985, 2015, 2026.9]) {
    const s = inYear(year);
    assert.ok(Math.abs(whenBorn(s.born).year - year) < 0.01 + Math.abs(year) * 1e-6);
    assert.ok(Math.abs(whenDead(s.dead) - year) < 1 + Math.abs(year) * 1e-3);
    assert.ok(s.dead > last);
    last = s.dead;
  }
});

test('the figures quoted on the page hold', () => {
  const now = inYear(2027);
  near(now.born, 117.6e9, 0.002);
  near(now.alive, 8.33e9, 0.005);
  near(now.dead, 109.3e9, 0.002);
  near(now.born / now.alive, 14, 0.02); // one in fourteen is alive
  near(inYear(1).dead / now.dead, 0.5, 0.01); // half of the dead died before year 1
  assert.ok(now.born - inYear(1950).born > inYear(-8000).born); // more births since 1950 than before farming
  // the last years agree with the UN's deaths per second
  const year = inYear(2026.9).dead - inYear(2025.9).dead;
  near(year / 31556952, PER_SECOND.deaths, 0.03);
});

test('ages and dates', () => {
  assert.equal(younger(0), 0);
  assert.equal(younger(130), 1);
  for (let a = 1; a <= 105; a++) assert.ok(younger(a) > younger(a - 1));
  near(yearOf(new Date(2026, 6, 2)), 2026.5, 1e-5);
});

const sand = createSand();

test('there is room for everybody, one cell for one grain', () => {
  const now = inYear(2027);
  assert.ok(sand.room.low > (now.dead / GRAIN) * 1.1);
  assert.ok(sand.room.top > now.alive / GRAIN);
  let low = 0;
  let top = 0;
  const seen = new Set();
  sand.order.forEach((o, i) => {
    if (!o) return;
    assert.ok(!seen.has(o));
    seen.add(o);
    if (o > 0) low++; else top++;
    const row = Math.floor(i / GLASS.w);
    const dx = (i % GLASS.w) - GLASS.x;
    assert.equal(o > 0, row > GLASS.neck);
    assert.ok(Math.abs(dx) < halfWidth(Math.abs(row - GLASS.neck) / GLASS.bulb));
  });
  assert.equal(low, sand.room.low);
  assert.equal(top, sand.room.top);
});

test('the surface is where the grains end', () => {
  const at = (row, dx) => sand.order[Math.round(row) * GLASS.w + GLASS.x + dx];
  for (const n of [9000, 55000, 109000]) {
    for (const dx of [-120, -30, 0, 45, 150]) {
      const row = sand.lowSurface(n, dx);
      if (Math.abs(dx) > halfWidth((row - GLASS.neck) / GLASS.bulb) - 12) continue;
      assert.ok(at(row + 6, dx) <= n && at(row - 6, dx) > n, `low ${n} ${dx}`);
    }
  }
  const row = sand.topSurface(8330, 0);
  assert.ok(-at(row + 4, 0) <= 8330 && -at(row - 4, 0) > 8330);
  const [col, r] = findTop(sand.order, 5000, 30);
  near(-sand.order[r * GLASS.w + col], 5000, 0.02);
});

test('layers follow each other in time', () => {
  ERAS.forEach((e, i) => {
    assert.ok(!i || e.dead > ERAS[i - 1].dead);
    assert.ok(Math.abs(whenDead(e.dead) - e.year) < 2 + Math.abs(e.year) * 1e-3);
  });
});
