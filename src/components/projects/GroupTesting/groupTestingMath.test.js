import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  minTesters,
  capacity,
  encode,
  decode,
  encodeRounds,
  decodeRounds,
  dorfmanTestsPerPerson,
  optimalGroup,
} from './groupTestingMath.js';

test('minTesters: the classic 1000-bottle puzzle', () => {
  assert.equal(minTesters(1000), 10);
  assert.equal(capacity(10), 1024);
  assert.equal(minTesters(1000, 2), 7); // 3^7 = 2187 >= 1000 > 3^6 = 729
  assert.equal(capacity(7, 2), 2187);
});

test('minTesters: powers of two and edge cases', () => {
  assert.equal(minTesters(1), 0);
  assert.equal(minTesters(2), 1);
  assert.equal(minTesters(512), 9);
  assert.equal(minTesters(513), 10);
  assert.equal(minTesters(1024), 10);
  assert.equal(minTesters(1025), 11);
  assert.equal(minTesters(4096), 12);
  assert.throws(() => minTesters(0), RangeError);
  assert.throws(() => minTesters(10, 0), RangeError);
});

test('minTesters is minimal: k-1 testers are never enough', () => {
  for (const rounds of [1, 2, 3, 9]) {
    for (let n = 2; n <= 3000; n++) {
      const k = minTesters(n, rounds);
      assert.ok(capacity(k, rounds) >= n);
      assert.ok(capacity(k - 1, rounds) < n);
    }
  }
});

test('encode/decode round-trips every bottle', () => {
  for (const n of [2, 3, 7, 8, 100, 1000, 4096]) {
    const k = minTesters(n);
    const seen = new Set();
    for (let b = 0; b < n; b++) {
      const bits = encode(b, k);
      assert.equal(bits.length, k);
      assert.equal(decode(bits), b);
      seen.add(bits.join(''));
    }
    assert.equal(seen.size, n); // every bottle has a unique pattern
  }
});

test('encode: known patterns (bit i = tester i)', () => {
  assert.deepEqual(encode(0, 4), [0, 0, 0, 0]);
  assert.deepEqual(encode(5, 4), [1, 0, 1, 0]);
  assert.deepEqual(encode(999, 10), [1, 1, 1, 0, 0, 1, 1, 1, 1, 1]);
});

test('multi-round encode/decode round-trips every bottle', () => {
  for (const [n, rounds] of [[1000, 2], [500, 3], [81, 2]]) {
    const k = minTesters(n, rounds);
    for (let b = 0; b < n; b++) {
      const digits = encodeRounds(b, k, rounds);
      assert.ok(digits.every((d) => d >= 0 && d <= rounds));
      assert.equal(decodeRounds(digits, rounds), b);
    }
  }
});

const close = (a, b, eps = 1e-4) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test('Dorfman formula: known values', () => {
  close(dorfmanTestsPerPerson(0.01, 11), 0.19557);
  close(dorfmanTestsPerPerson(0.05, 5), 0.42622);
  close(dorfmanTestsPerPerson(0.1, 4), 0.5939);
  close(dorfmanTestsPerPerson(0, 10), 0.1); // nobody infected: one test per pool
  assert.equal(dorfmanTestsPerPerson(0.3, 1), 1);
  assert.throws(() => dorfmanTestsPerPerson(-0.1, 5), RangeError);
});

test('optimalGroup: known optima and the break-even point', () => {
  assert.deepEqual(
    { g: optimalGroup(0.01).g, helps: optimalGroup(0.01).poolingHelps },
    { g: 11, helps: true },
  );
  assert.equal(optimalGroup(0.05).g, 5);
  assert.equal(optimalGroup(0.1).g, 4);
  assert.equal(optimalGroup(0).g, 100); // bounded by the search range
  // Pooling stops paying off above p = 1 - 3^(-1/3) ≈ 0.3066.
  assert.equal(optimalGroup(0.3).poolingHelps, true);
  assert.equal(optimalGroup(0.32).poolingHelps, false);
  assert.equal(optimalGroup(0.99).poolingHelps, false);
});
