// ---------------------------------------------------------------------------
// Group testing math -- pure functions, no React. Unit-tested in
// groupTestingMath.test.js (run with `npm test`). Deliberately NOT named
// groupTesting.js: on case-insensitive filesystems (Windows) the extensionless
// import of GroupTesting.jsx in main.jsx would resolve to it instead.
//
// Bottles are numbered from 0 to n-1. Tester i drinks from every bottle whose
// i-th bit (value 2^i) is 1, so the set of testers who get sick spells out the
// poisoned bottle's number in binary. Bottle 0 is the one nobody drinks from.
// ---------------------------------------------------------------------------

export const SIM_MIN_BOTTLES = 2;
export const SIM_MAX_BOTTLES = 4096;
export const CALC_MAX_BOTTLES = 1e12;
export const CALC_MAX_ROUNDS = 100;
export const POOL_MIN_GROUP = 2;
export const POOL_MAX_GROUP = 100;

// Smallest k with (rounds + 1)^k >= n. Integer loop instead of
// Math.log, so 2^10 vs 1000 can never fall on the wrong side of a rounding.
export function minTesters(n, rounds = 1) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n must be a positive integer');
  if (!Number.isInteger(rounds) || rounds < 1) throw new RangeError('rounds must be a positive integer');
  const base = rounds + 1;
  let k = 0;
  let capacity = 1;
  while (capacity < n) {
    capacity *= base;
    k++;
  }
  return k;
}

// How many bottles k testers can handle with the given number of rounds.
export function capacity(k, rounds = 1) {
  return (rounds + 1) ** k;
}

// Does tester `i` drink from bottle `bottle`? (single round)
export function drinks(bottle, i) {
  return Math.floor(bottle / 2 ** i) % 2 === 1;
}

// Bit pattern of a bottle: bits[i] === 1 means tester i drinks (and, if this
// bottle is poisoned, gets sick).
export function encode(bottle, k) {
  const bits = [];
  for (let i = 0; i < k; i++) bits.push(drinks(bottle, i) ? 1 : 0);
  return bits;
}

// Inverse of encode: sick testers -> bottle number.
export function decode(bits) {
  return bits.reduce((sum, bit, i) => sum + bit * 2 ** i, 0);
}

// Multi-round scheme: bottle number in base (rounds + 1). Digit d for tester i
// means "tester i drinks from this bottle in round d" (0 = never drinks). The
// round in which each tester falls ill (0 = never) reads back the digits.
export function encodeRounds(bottle, k, rounds) {
  const base = rounds + 1;
  const digits = [];
  for (let i = 0; i < k; i++) digits.push(Math.floor(bottle / base ** i) % base);
  return digits;
}

export function decodeRounds(digits, rounds) {
  const base = rounds + 1;
  return digits.reduce((sum, d, i) => sum + d * base ** i, 0);
}

// Dorfman two-stage pooling: expected tests per person for prevalence p and
// group size g. One test per pool (1/g per person), plus everyone retested
// individually when the pool is positive (probability 1 - (1-p)^g).
// g = 1 is plain individual testing: exactly 1 test per person.
export function dorfmanTestsPerPerson(p, g) {
  if (!(p >= 0 && p <= 1)) throw new RangeError('p must be between 0 and 1');
  if (!Number.isInteger(g) || g < 1) throw new RangeError('g must be a positive integer');
  if (g === 1) return 1;
  return 1 / g + 1 - (1 - p) ** g;
}

// Expected tests per person for every g in [gMin, gMax] -- the chart data.
export function dorfmanCurve(p, gMin = POOL_MIN_GROUP, gMax = POOL_MAX_GROUP) {
  const points = [];
  for (let g = gMin; g <= gMax; g++) points.push({ g, tests: dorfmanTestsPerPerson(p, g) });
  return points;
}

// Best group size in [gMin, gMax]. `poolingHelps` is false when no group size
// beats 1 test per person -- then individual testing is the better choice.
export function optimalGroup(p, gMin = POOL_MIN_GROUP, gMax = POOL_MAX_GROUP) {
  let best = { g: gMin, tests: Infinity };
  for (const point of dorfmanCurve(p, gMin, gMax)) {
    if (point.tests < best.tests) best = point;
  }
  return { ...best, poolingHelps: best.tests < 1 };
}
