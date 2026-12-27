import test from 'node:test';
import assert from 'node:assert/strict';
import { MEAT, cook, evaporation, frameAt, saturation } from './heat.js';

test('water vapour data match the tables', () => {
  assert.ok(Math.abs(saturation(20) - 2339) < 15);
  assert.ok(Math.abs(saturation(60) - 19940) < 200);
  assert.equal(evaporation(10, 1), 0); // colder than the dew point: nothing leaves
});

test('without evaporation the core follows the exact solution for a cylinder', () => {
  // wrapped from the start, small steps in temperature so radiation is nearly constant
  const { frames } = cook({ thickness: 100, air: 40, start: 38, target: 39.6, wrapAt: 0 });
  const Tm = 312.4;
  const h = MEAT.convection + 4 * MEAT.emissivity * 5.67e-8 * Tm ** 3;
  const Bi = (h * 0.05) / MEAT.conductivity;
  const J0 = (x) => { let s = 0; for (let k = 0, a = 1; k < 25; k++) { s += a; a *= -(x * x) / 4 / (k + 1) ** 2; } return s; };
  const J1 = (x) => { let s = 0; for (let k = 0, a = x / 2; k < 25; k++) { s += a; a *= -(x * x) / 4 / ((k + 1) * (k + 2)); } return s; };
  let lo = 1e-6;
  let hi = 2.4;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m * J1(m) < Bi * J0(m)) lo = m; else hi = m; }
  const C = (2 / lo) * (J1(lo) / (J0(lo) ** 2 + J1(lo) ** 2));
  const hour = 2.5;
  const Fo = (MEAT.diffusivity * hour * 3600) / 0.05 ** 2;
  const exact = 40 - 2 * C * Math.exp(-lo * lo * Fo);
  assert.ok(Math.abs(frameAt(frames, hour).core - exact) < 0.03, `${frameAt(frames, hour).core} vs ${exact}`);
});

test('a thick piece at 110 °C stalls between 55 and 75 °C and is done in 10 to 18 hours', () => {
  const run = cook({ thickness: 110, air: 110, target: 90 });
  assert.ok(run.done > 10 && run.done < 18, `${run.done}`);
  assert.ok(run.stall.to - run.stall.from > 2);
  assert.ok(run.stall.core > 55 && run.stall.core < 75);
  assert.ok(run.loss > 0.2 && run.loss < 0.4);
});

test('foil ends the stall and saves hours and water', () => {
  const open = cook({ thickness: 110, air: 110, target: 90 });
  const foil = cook({ thickness: 110, air: 110, target: 90, wrapAt: 62 });
  assert.ok(open.done - foil.done > 2);
  assert.ok(foil.loss < open.loss);
});

test('the core only warms, the surface stays below the air', () => {
  const { frames } = cook({ thickness: 60, air: 120, target: 70 });
  frames.forEach((f, i) => {
    assert.ok(f.surface < 120);
    if (i) assert.ok(f.core >= frames[i - 1].core - 1e-3);
  });
});
