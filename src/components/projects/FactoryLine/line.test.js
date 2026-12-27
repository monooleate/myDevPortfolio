import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE, bestRate, createLine, randomRates } from './line.js';

const near = (a, b, rel) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} is not within ${rel * 100}% of ${b}`);
const run = (setup, warm = 40, hours = 400) => {
  const line = createLine(setup);
  line.advance(warm * 3600);
  const { t, out, area } = line;
  line.advance(hours * 3600);
  return { line, rate: (line.out - out) / hours, inside: (line.area - area) / (line.t - t) };
};

test('without variation the slowest machine sets the output', () => {
  near(run({ cycles: [40, 45, 60, 50, 35], cv: 0, limit: 12 }).rate, 60, 0.005);
});

test('speeding up another machine changes nothing, speeding up the slowest does', () => {
  near(run({ cycles: [20, 45, 60, 50, 35], cv: 0, limit: 12 }).rate, 60, 0.005);
  near(run({ cycles: [40, 45, 40, 50, 35], cv: 0, limit: 12 }).rate, 72, 0.005);
});

test('five equal machines with five pieces and full variation reach 5/9 of their speed', () => {
  const cycles = [60, 60, 60, 60, 60];
  near(randomRates(cycles, 20)[4], (60 * 5) / 9, 1e-9);
  near(randomRates(cycles, 20)[19], (60 * 20) / 24, 1e-9);
  near(run({ cycles, cv: 1, limit: 5 }).rate, (60 * 5) / 9, 0.02);
});

test('the simulation agrees with the exact result on an uneven line', () => {
  const cycles = [40, 45, 60, 50, 35];
  near(run({ cycles, cv: 1, limit: 8 }).rate, randomRates(cycles, 8)[7], 0.02);
  assert.ok(randomRates(cycles, 40).every((r, i) => r <= bestRate(cycles, i + 1) + 1e-9));
});

test("Little's law: pieces inside = output × lead time", () => {
  const { line } = run({ cycles: [40, 45, 60, 50, 35], cv: 0.6, limit: 14 });
  const m = line.measure(7200);
  near(m.inside, 14, 1e-6);
  near((m.rate / 3600) * m.lead, m.inside, 0.12);
});

test('without a limit the store fills up in front of the bottleneck, the output stays', () => {
  const { line, rate } = run({ cycles: [25, 25, 60, 50, 35], cv: 0.3, limit: Infinity }, 0, 4);
  near(rate, 60, 0.08);
  assert.ok(line.stations[2].queue.length > 200);
  line.advance(40 * 3600);
  assert.ok(line.inside <= STORE);
});

test('a stopped machine does no work and starts again', () => {
  const line = createLine({ cycles: [60, 60], cv: 0, limit: 4 });
  line.advance(600);
  line.stations[1].stopped = 600;
  const { out } = line;
  line.advance(590);
  assert.equal(line.out, out);
  line.advance(200);
  assert.ok(line.out > out);
});
