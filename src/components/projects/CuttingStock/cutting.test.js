import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, area, boardArea, boardsSaved, createPuzzle, createSolver, fits, logVariants, lying, snap } from './cutting.js';

const valid = (parts, placed) => {
  assert.equal(new Set(placed.map((p) => p.id)).size, placed.length);
  placed.forEach((p, i) => {
    const s = lying(parts[p.id], p.turned);
    assert.deepEqual([p.w, p.h], [s.w, s.h]);
    assert.ok(fits(p, placed.filter((_, j) => j !== i)), `part ${p.id} overlaps or hangs over`);
  });
};

test('every puzzle has a layout without waste', () => {
  for (const n of [8, 12, 16]) {
    for (let seed = 1; seed <= 20; seed++) {
      const parts = createPuzzle(n, seed);
      assert.equal(parts.length, n);
      assert.equal(parts.reduce((s, p) => s + area(p), 0), boardArea);
      valid(parts, parts.map((p) => ({ id: p.id, ...p.home, ...lying(p, p.home.turned) })));
    }
  }
});

test('the solver only returns valid layouts and never gets worse', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const parts = createPuzzle(12, seed);
    const solver = createSolver(parts, seed);
    let last = solver.best.used;
    for (let i = 0; i < 10; i++) {
      solver.run(200);
      assert.ok(solver.best.used >= last);
      last = solver.best.used;
      valid(parts, solver.best.placed);
      assert.equal(solver.best.placed.reduce((s, p) => s + p.w * p.h, 0), solver.best.used);
    }
  }
});

test('snapping closes a small gap and leaves a big one', () => {
  const o = [{ x: 0, y: 0, w: 1000, h: 500 }];
  assert.deepEqual(snap({ x: 1018, y: 12, w: 300, h: 300 }, o, 40), { x: 1000, y: 0, w: 300, h: 300 });
  assert.equal(snap({ x: 1200, y: 700, w: 300, h: 300 }, o, 40).x, 1200);
  assert.equal(snap({ x: BOARD.w - 310, y: 700, w: 300, h: 300 }, o, 40).x, BOARD.w - 300);
});

test('number of variants and saved boards', () => {
  assert.ok(Math.abs(10 ** logVariants(3) - 48) < 1e-9);
  assert.ok(Math.abs(boardsSaved(100, 0.2, 0.1) - 100 / 9) < 1e-9);
  assert.equal(boardsSaved(100, 0.1, 0.1), 0);
});
