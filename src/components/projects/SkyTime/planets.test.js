import test from 'node:test';
import assert from 'node:assert/strict';
import { apart, apply, daysOf, facing, sceneOf } from './astro.js';
import { PLANETS, lag, moon, solarSystem } from './planets.js';

const DEG = 180 / Math.PI;
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not within ${by} of ${b}`);

/** The sky of a moment in universal time, as seen from a place. */
function sky(year, month, date, hours, latitude = 0, east = 0) {
  const day = MONTHS.slice(0, month - 1).reduce((a, b) => a + b, 0) + date - 1 + hours / 24;
  const scene = sceneOf({ year, day, east, latitude, az: 0, alt: 0, exact: true });
  const list = solarSystem(scene, latitude);
  return { scene, of: (id) => list.find((b) => b.id === id), list };
}
/** Right ascension and declination of date, in degrees. */
function place(scene, to) {
  const v = apply(scene.tilted, to);
  return [(Math.atan2(v[1], v[0]) * DEG + 360) % 360, Math.asin(v[2]) * DEG];
}

test('a day of the year is a real date, in leap years too', () => {
  assert.equal(daysOf(2000, 0.5), 0);
  assert.equal(daysOf(2024, 59) - daysOf(2024, 58), 2, '1 March comes two days after 28 February');
  assert.equal(daysOf(2023, 59) - daysOf(2023, 58), 1);
  assert.equal(daysOf(2001, 0) - daysOf(2000, 0), 366);
  assert.equal(daysOf(50, 0) - daysOf(49, 0), 365, 'the first century is not the twentieth');
  assert.equal(daysOf(-2599, 100) - daysOf(-2600, 100), 365);
});

test('the Moon is where Meeus has it on 12 April 1992', () => {
  const { lon, lat, km } = moon(-0.077221081451);
  near(((lon * DEG) % 360 + 360) % 360, 133.162655, 0.01, 'longitude');
  near(lat * DEG, -3.229126, 0.01, 'latitude');
  near(km, 368409.7, 60, 'distance');
});

test('Venus is where Meeus has it on 20 December 1992', () => {
  const { scene, of } = sky(1992, 12, 20, 0);
  const [ra, dec] = place(scene, of('venus').to);
  near(ra, 316.173, 0.05);
  near(dec, -18.888, 0.05);
});

test('the Moon covers the Sun where the eclipses of 1999 and 2017 were total', () => {
  const august99 = sky(1999, 8, 11, 11 + 3 / 60, 45.1, 24.3); // Romania
  assert.ok(apart(august99.of('sun').to, august99.of('moon').to) < 0.1);
  const august17 = sky(2017, 8, 21, 18 + 25.5 / 60, 37, -87.7); // Kentucky
  assert.ok(apart(august17.of('sun').to, august17.of('moon').to) < 0.1);
  assert.ok(august17.of('moon').lit < 0.001, 'a new Moon');
  const budapest = sky(1999, 8, 11, 11, 47.5, 19.04);
  near(apart(budapest.of('sun').to, budapest.of('moon').to), 0.05, 0.08, 'nearly total over Budapest');
});

test('Jupiter and Saturn stood a tenth of a degree apart on 21 December 2020', () => {
  const { of } = sky(2020, 12, 21, 18.3);
  near(apart(of('jupiter').to, of('saturn').to), 0.1, 0.03);
});

test('Mars came as near as it does in 60 000 years in August 2003', () => {
  const { of } = sky(2003, 8, 27, 10);
  near(of('mars').au, 0.3727, 0.001);
  near(of('mars').mag, -2.9, 0.1);
});

test('the Sun crosses the equator in March, four thousand years ago too', () => {
  for (const year of [-2000, 0, 1000, 2026]) {
    const { scene, of } = sky(year, 3, 20, 12);
    near(place(scene, of('sun').to)[1], 0, 0.6, `declination in ${year}`);
  }
  const { scene, of } = sky(2026, 6, 21, 12 - 19.04 / 15, 47.5, 19.04); // midsummer noon in Budapest
  near(facing(apply(scene.ground, of('sun').to))[1] * DEG, 90 - 47.5 + 23.44, 0.1);
});

test('every body has a direction, a distance and, but for the Sun and the Moon, a brightness', () => {
  for (const year of [-3000, -500, 1066, 2026, 3000]) {
    const { list } = sky(year, 7, 1, 0, 47.5, 19);
    assert.deepEqual(list.map((b) => b.id), ['sun', 'moon', ...PLANETS]);
    for (const b of list) {
      near(Math.hypot(...b.to), 1, 1e-9, b.id);
      assert.ok(b.au > 0 && (b.id === 'sun' || b.id === 'moon' || Number.isFinite(b.mag)), `${b.id} in ${year}`);
    }
    near(list[1].au * 149597870.7, 384400, 26000, 'the Moon');
    assert.ok(list[1].lit >= 0 && list[1].lit <= 1);
  }
});

test('the clocks of the Earth fall behind: a minute today, most of a day at the pyramids', () => {
  near(lag(2000), 84, 30);
  near(lag(-2600) / 3600, 17, 2);
});
