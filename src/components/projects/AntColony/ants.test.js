import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELDS, GRID, SPOT, createColony, paint, shortest } from './ants.js';

test('shortest way: straight on an empty field, around the corners otherwise', () => {
  const free = shortest(FIELDS.empty(), [30, 56], [170, 56]);
  assert.equal(free.line.length, 2);
  assert.ok(Math.abs(free.length - 140) < 1e-9);
  const near = shortest(FIELDS.bridge(), [30, 56], [170, 56]).length;
  const far = shortest(FIELDS.shortcut(), [30, 56], [170, 56]).length;
  assert.ok(near > 140 && near < 145 && far > 160 && far < 168);
  const shut = FIELDS.empty();
  paint(shut, 96, 0, 102, GRID.h);
  assert.equal(shortest(shut, [30, 56], [170, 56]), null);
});

test('the colony finds nearly the shortest way on an open field and between two gaps', () => {
  for (const field of ['empty', 'bridge']) {
    const colony = createColony({ wall: FIELDS[field](), seed: 2 });
    for (let i = 0; i < 4000; i++) colony.step();
    const best = shortest(colony.wall, colony.nest, colony.food).length;
    assert.ok(colony.recent() < best * 1.12, `${field}: ${colony.recent()} vs ${best}`);
    assert.ok(colony.recent() > best - 2 * SPOT);
  }
});

test('ants never stand in a wall and still deliver in the maze', () => {
  const colony = createColony({ wall: FIELDS.maze(), seed: 1 });
  for (let i = 0; i < 3500; i++) colony.step();
  assert.ok(colony.delivered > 300, `${colony.delivered}`);
  assert.ok(colony.list.every((a) => !colony.wall[(a.y | 0) * GRID.w + (a.x | 0)]));
});
