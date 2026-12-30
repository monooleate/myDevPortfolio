import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BENCHMARKS, END, ERAS, GRAIN, PER_SECOND, inYear, whenBorn, mixAhead, stillAlive, whenDead, younger, yearOf } from './people.js';
import { GLASS, createSand, findTop, halfWidth } from './sand.js';
import { picturePdf } from './pdf.js';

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
  for (const year of [-150000, -60000, -20000, -3000, -500, 400, 1300, 1700, 1800, 1914, 1985, 2015, 2026.9, 2050, 2099, 2130]) {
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

test('the future: today\'s people pass, and the parts add up', () => {
  const today = inYear(2027);
  // the UN's own age groups: those of 2027 still there in 2032, 2042, 2052, 2092 (billion)
  for (const [years, left] of [[5, 8.05], [15, 7.332], [25, 6.487], [65, 2.37]]) near(stillAlive(years) * 8.369, left, 0.001);
  let last = 1;
  for (let y = 0.5; y <= END - 2027; y += 0.5) {
    const s = stillAlive(y);
    const then = inYear(2027 + y);
    assert.ok(s <= last && s >= 0);
    // nobody is counted twice: today's people are part of the living, and those who died are part of the dead
    assert.ok(s * today.alive <= then.alive);
    assert.ok((1 - s) * today.alive <= (then.dead - today.dead) * 1.02);
    last = s;
  }
  assert.equal(last, 0);
  const left = (y) => (stillAlive(y - 2027) * today.alive) / GRAIN;
  assert.ok(left(2136) > 0.5 && left(2138) < 0.5); // the last grain falls around 2137, as the page says
  assert.ok(left(2064) * 2 > inYear(2064).alive / GRAIN && left(2070) * 2 < inYear(2070).alive / GRAIN); // a minority from about 2067
  const mix = mixAhead(today, 16);
  assert.ok(mix.every((p) => p >= 0 && p <= 1) && mix[0] > 0.9 && mix[15] < 0.01);
  near((mix.reduce((a, b) => a + b, 0) / 16) * (inYear(END).dead - today.dead), today.alive, 0.01);
});

const sand = createSand();

test('there is room for everybody, one cell for one grain', () => {
  const now = inYear(2027);
  assert.ok(sand.room.low > (now.dead / GRAIN) * 1.1);
  assert.ok(sand.room.top > now.alive / GRAIN);
  assert.ok(sand.room.low > (inYear(END).dead / GRAIN) * 1.05);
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

test('the PDF is one whole page, and its table of contents points at the objects', () => {
  const jpeg = Uint8Array.from({ length: 999 }, (_, i) => (i * 37) % 256);
  for (const page of [[210, 297], [297, 420]]) {
    const pdf = Buffer.from(picturePdf({ jpeg, w: 3308, h: 4678, page, title: 'Őrült űr', date: new Date(0) }));
    const text = pdf.toString('latin1');
    const table = Number(text.match(/startxref\n(\d+)/)[1]);
    assert.equal(text.slice(table, table + 4), 'xref');
    const starts = [...text.slice(table).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    assert.equal(starts.length, 6);
    starts.forEach((s, i) => assert.ok(text.startsWith(`${i + 1} 0 obj\n`, s), `object ${i + 1}`));
    const [, w, h] = text.match(/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/).map(Number);
    assert.ok(Math.abs(w - (page[0] / 25.4) * 72) < 0.01 && Math.abs(h - (page[1] / 25.4) * 72) < 0.01);
    assert.ok(pdf.includes(Buffer.from(jpeg)) && text.includes('/Length 999 ') && text.includes('<FEFF0150'));
    assert.ok(Math.abs(3308 / 4678 - w / h) < 0.001, 'the picture would be stretched');
  }
});
