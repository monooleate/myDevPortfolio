import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONSTELLATIONS } from './names.js';
import { apart, poleOfEquator, starAt } from './astro.js';

const file = (name) => readFileSync(new URL(name, import.meta.url));
const meta = JSON.parse(file('./stars.json'));
const bytes = file('./stars.bin');
const stars = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
const star = Object.fromEntries(meta.names.map(([i, name]) => [name, i]));

test('the two data files belong together', () => {
  assert.equal(stars.length, meta.count * 8);
  assert.equal(meta.of.length, meta.count);
  for (const figure of meta.figures) for (const i of figure.lines.flat()) assert.ok(Number.isInteger(i) && i >= 0 && i < meta.count, `${figure.id}: ${i}`);
  assert.ok(stars.every(Number.isFinite));
});

test('all 88 constellations have a figure and a name in three languages', () => {
  assert.equal(meta.cons.length, 88);
  assert.deepEqual(Object.keys(CONSTELLATIONS).sort(), [...meta.cons].sort());
  assert.deepEqual(meta.figures.map((f) => f.id).sort(), [...meta.cons].sort());
  for (const [id, words] of Object.entries(CONSTELLATIONS)) assert.ok(words.length === 3 && words.every(Boolean), id);
});

test('the stars are sorted by brightness, Sirius first', () => {
  assert.equal(star.Sirius, 0);
  for (let i = 1; i < meta.count; i++) assert.ok(starAt(stars, i, 0).mag >= starAt(stars, i - 1, 0).mag - 1e-3, `star ${i}`);
});

test('the texts of the page say what the data says', () => {
  assert.equal(meta.count, 8966);
  assert.equal(meta.names.length, 358);
  assert.equal([...Array(meta.count).keys()].filter((i) => Math.hypot(stars[i * 8], stars[i * 8 + 1], stars[i * 8 + 2]) > 9e4).length, 206);
  const fromPole = (name, year) => apart(starAt(stars, star[name], year - 2000).to, poleOfEquator(year));
  assert.ok(fromPole('Thuban', -2599) < 1.2 && fromPole('Polaris', -2599) > 25);
  assert.ok(fromPole('Vega', 13600) < 6);
  const crux = (year) => 90 - 47.5 + 90 - fromPole('Acrux', year); // how high it gets over Budapest, in degrees
  assert.ok(crux(-4999) > 10 && crux(2026) < -20);
});
