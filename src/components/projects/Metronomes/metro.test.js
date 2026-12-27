import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, SWING, createBoard, order } from './metro.js';

const cycles = (n) => Math.round((n * 2 * Math.PI) / DT);
const run = (setup, n) => {
  const board = createBoard(setup);
  for (let i = 0; i < cycles(n); i++) board.step();
  return board;
};

test('on a rolling board 30 metronomes fall in step', () => {
  for (const seed of [1, 2, 3]) assert.ok(order(run({ n: 30, coupling: 0.1, seed }, 120)).r > 0.97);
});

test('on a fixed board they never do', () => {
  const r = [];
  const board = createBoard({ n: 30, coupling: 0, seed: 1 });
  for (let k = 0; k < 8; k++) {
    for (let i = 0; i < cycles(15); i++) board.step();
    r.push(order(board).r);
  }
  assert.ok(Math.max(...r) < 0.6, r.join(' '));
  assert.equal(board.shift, 0);
});

test('a single metronome settles at twice the critical angle', () => {
  const board = run({ n: 1, coupling: 0, spread: 0 }, 200);
  let top = 0;
  for (let i = 0; i < cycles(2); i++) {
    board.step();
    top = Math.max(top, Math.abs(board.angle[0]));
  }
  assert.ok(Math.abs(top - 2 * SWING) < 0.05, `${top}`);
});

test('if they differ too much, the order suffers', () => {
  const even = order(run({ n: 30, coupling: 0.05, spread: 0.001, seed: 2 }, 90)).r;
  const uneven = order(run({ n: 30, coupling: 0.05, spread: 0.08, seed: 2 }, 90)).r;
  assert.ok(even > 0.97 && uneven < 0.8, `${even} ${uneven}`);
});
