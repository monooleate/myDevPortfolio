import test from 'node:test';
import assert from 'node:assert/strict';
import { createLife, parseRle, parseRule, ruleText } from './life.js';
import { PATTERNS, RULES } from './patterns.js';

const shape = (id) => PATTERNS.find((p) => p.id === id).shape;
const start = (id, cols = 80, rows = 80, rule = 'B3/S23') => {
  const life = createLife(cols, rows, parseRule(rule));
  life.place(shape(id));
  return life;
};
const run = (life, n) => { for (let i = 0; i < n; i++) life.advance(); return life; };
const picture = (life, dx = 0, dy = 0) => {
  const out = [];
  for (let y = 0; y < life.rows; y++) for (let x = 0; x < life.cols; x++) if (life.alive(x, y)) out.push(`${x + dx},${y + dy}`);
  return out.sort().join(' ');
};

test('rules survive a round trip', () => {
  for (const r of RULES) assert.equal(ruleText(parseRule(r.rule)), r.rule);
});

test('every neighbour count follows Conway\'s rule', () => {
  const around = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
  for (const alive of [false, true]) {
    for (let n = 0; n <= 8; n++) {
      const life = createLife(10, 10);
      if (alive) life.set(5, 5, true);
      for (const [x, y] of around.slice(0, n)) life.set(4 + x, 4 + y, true);
      life.advance();
      assert.equal(life.alive(5, 5), n === 3 || (alive && n === 2), `${alive} ${n}`);
    }
  }
});

test('a glider is itself again after 4 steps, one cell further on the diagonal', () => {
  const life = start('glider');
  const before = picture(life, 1, 1);
  assert.equal(picture(run(life, 4)), before);
});

test('the spaceship moves two cells in 4 steps', () => {
  const life = start('ship');
  const before = picture(life, -2, 0);
  assert.equal(picture(run(life, 4)), before);
});

test('oscillators repeat with their known periods', () => {
  assert.equal(run(start('pulsar'), 10).period, 3);
  assert.equal(run(start('penta'), 40).period, 15);
});

test('the glider gun adds a glider every 30 steps and is not hit by its own', () => {
  const life = start('gun', 60, 60);
  run(life, 30);
  assert.equal(life.population, 36 + 5);
  run(life, 1470); // gliders have been leaving the board for a long time
  assert.equal(life.period, 30);
  const again = picture(life);
  assert.equal(picture(run(life, 30)), again);
});

test('gliders leave without a trace', () => {
  const life = run(start('glider', 40, 40), 400);
  assert.equal(life.population, 0);
});

test('R-pentomino settles at step 1103 with 116 cells, diehard dies at 130', () => {
  const life = run(start('rpent', 560, 560), 1102);
  const last = life.population;
  life.advance();
  assert.equal(life.population, 116);
  assert.notEqual(last, 116);
  run(life, 12);
  assert.equal(life.population, 116);

  const hard = run(start('diehard'), 129);
  assert.ok(hard.population > 0);
  hard.advance();
  assert.equal(hard.population, 0);
});

test('the HighLife replicator makes a copy of itself in 12 steps', () => {
  const life = run(start('replicator', 80, 80, 'B36/S23'), 12);
  assert.equal(life.population, 2 * shape('replicator').cells.length);
});

test('resizing keeps the cells, population matches the board', () => {
  const life = run(start('rpent'), 100);
  const bigger = life.resized(120, 100);
  assert.equal(picture(bigger), picture(life, 20, 10));
  assert.equal(bigger.population, picture(life).split(' ').length);
  assert.equal(bigger.step, 100);
});

test('patterns are read correctly', () => {
  assert.deepEqual(parseRle('bob$2bo$3o!'), { w: 3, h: 3, cells: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]] });
  assert.equal(shape('gun').cells.length, 36);
  assert.equal(shape('gun').w, 36);
});
