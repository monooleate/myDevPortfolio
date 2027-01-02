import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIASES, search } from './search.js';
import { CONSTELLATIONS } from './names.js';

const items = [
  ...Object.entries(CONSTELLATIONS).map(([id, names]) => ({ id, names: [...names, id, ...(ALIASES[id] ?? [])] })),
  { id: 'Regulus', names: ['Regulus'] }, { id: 'Sirius', names: ['Szíriusz', 'Sirius'] },
];
const first = (query) => search(items, query)[0]?.id;

test('every constellation is found first by its Latin, Hungarian and English name', () => {
  for (const [id, names] of Object.entries(CONSTELLATIONS)) {
    for (const name of names) assert.equal(first(name), id, name);
  }
});

test('accents, capitals, spaces and hyphens do not matter', () => {
  assert.equal(first('szuz'), 'Vir');
  assert.equal(first('NAGYMEDVE'), 'UMa');
  assert.equal(first('nagy-medve'), 'UMa');
  assert.equal(first(' bootes '), 'Boo');
  assert.equal(first('sziriusz'), 'Sirius');
});

test('everyday names lead to the constellation', () => {
  assert.ok(Object.keys(ALIASES).every((id) => id in CONSTELLATIONS));
  assert.equal(first('göncöl'), 'UMa');
  assert.equal(first('big dipper'), 'UMa');
  assert.equal(first('fiastyuk'), 'Tau');
});

test('the beginning of a word comes before the middle of one', () => {
  const ids = search(items, 'medve').map((item) => item.id);
  assert.deepEqual(ids.slice(0, 2).sort(), ['UMa', 'UMi']);
});

test('nothing for nonsense, and nothing for an empty query', () => {
  assert.deepEqual(search(items, 'qqqq'), []);
  assert.deepEqual(search(items, ' - '), []);
});
