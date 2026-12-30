import test from 'node:test';
import assert from 'node:assert/strict';
import { BEHIND, SPAN, bestNight, apart, apply, camera, facing, flat, flip, horizon, mul, poleOfEquator, precession, round, sceneOf, sidereal, slideOf, sphere, starAt, sunLongitude, tiltOf, yearsOf, zoomOf } from './astro.js';

const DEG = 180 / Math.PI;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not within ${by} of ${b}`);

// rows of stars.bin: x y z, vx vy vz, absolute magnitude, colour
const STARS = new Float32Array([
  -0.494323, 2.476731, -0.758485, 0.00000953, -0.00001207, -0.00001221, 1.454, 0, // Sirius
  1.3431, 1.047629, 132.614909, -0.00001171, 0.00002692, -0.00001748, -3.643, 0.6, // Polaris
  -34.416017, -20.758849, 83.796391, -0.00000225, 0.00002838, -0.00000864, -1.171, 0, // Thuban
  -8.823448, -5.932531, 3.698938, -0.00005905, 0.0000322, -0.00010473, -0.307, 1.2, // Arcturus
]);
const [SIRIUS, POLARIS, THUBAN, ARCTURUS] = [0, 1, 2, 3];
const fromPole = (star, year) => apart(starAt(STARS, star, year - 2000).to, poleOfEquator(year));

test('the precession matrix is the one ERFA gives', () => {
  const erfa = [0.996704414115921, 0.0743780189319321, 0.032376244093456, -0.0743780273181962, 0.997229389445453, -0.00120576884272359,
    -0.0323762248276658, -0.00120628603969761, 0.999475024670401];
  precession(1666.666).forEach((v, i) => near(v, erfa[i], 1e-13, `element ${i}`));
});

test('the axis leans 23.44 degrees today and leaned more ten thousand years ago', () => {
  near(tiltOf(2000) * DEG, 23.4393, 0.0001);
  near(tiltOf(-8000) * DEG, 24.2, 0.1);
});

test('the pole stars: Polaris now, Thuban when the pyramids were built', () => {
  near(fromPole(POLARIS, 2026), 0.63, 0.03);
  near(fromPole(POLARIS, 2102), 0.46, 0.02);
  assert.ok(fromPole(THUBAN, -2796) < 0.12);
  assert.ok(fromPole(THUBAN, 2026) > 20);
  assert.ok(fromPole(POLARIS, -2796) > 20);
});

test('the stars move: Arcturus 2.28 arc seconds a year, Sirius is brightest in about 65 000 years', () => {
  near(apart(starAt(STARS, ARCTURUS, 0).to, starAt(STARS, ARCTURUS, 1000).to) * 3600, 2279, 3);
  near(starAt(STARS, SIRIUS, 26).mag, -1.44, 0.01);
  const later = starAt(STARS, SIRIUS, 65000).mag;
  near(later, -1.74, 0.02);
  assert.ok(later < starAt(STARS, SIRIUS, 30000).mag && later < starAt(STARS, SIRIUS, 100000).mag);
});

test('the sky has turned 280.46 degrees over Greenwich at noon on 1 January 2000', () => {
  near(sidereal(2000, 0.5, 0, true) * DEG, 280.46646, 1e-6);
  near(sidereal(2000, 0.5, 19, true) * DEG, 299.46646, 1e-6);
  near(((sidereal(2000, 1.5, 0, true) - sidereal(2000, 0.5, 0, true)) * DEG + 360) % 360, 0.9856, 0.0001, 'a day later');
  near(sidereal(2000, 0.5, 0) * DEG, 280.46646, 0.5, 'by the calendar of the seasons');
});

test('far years have their spring on the same day as ours', () => {
  for (const year of [-150000, -2560, 1800, 2026, 2200, 150000]) {
    const march20 = 78.9;
    const l = sunLongitude(year, march20) * DEG;
    assert.ok(Math.min(l, 360 - l) < 2.5, `${year}: ${l}`); // the mean Sun runs two degrees behind the true one in March
  }
});

test('the pole stands as high as the latitude, due north', () => {
  for (const latitude of [47.5, 0, -33.9]) {
    const [az, alt] = facing(apply(horizon(latitude, 1.234), [0, 0, 1]));
    near(alt * DEG, latitude, 1e-9);
    if (latitude) near(Math.min(az, 2 * Math.PI - az), 0, 1e-9);
  }
});

test('at midsummer noon the Sun is in the south, 66 degrees high over Budapest', () => {
  const east = 19.04;
  const { sun } = sceneOf({ year: 2026, day: 171.5 - east / 360, east, latitude: 47.5, az: 0, alt: 0, exact: true });
  const [az, alt] = facing(sun);
  near(az * DEG, 180, 2);
  near(alt * DEG, 90 - 47.5 + 23.44, 0.1);
});

test('the camera looks where it is told to, with east on its right when it faces north', () => {
  const north = camera(0, 0);
  assert.deepEqual(apply(north, [1, 0, 0]).map(Math.round), [1, 0, 0]);
  assert.deepEqual(apply(north, [0, 1, 0]).map(Math.round), [0, 0, 1]);
  const [az, alt] = [2.2, 0.7];
  const to = [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)];
  const seen = apply(camera(az, alt), to);
  near(seen[2], 1, 1e-12);
  facing(to).forEach((v, i) => near(v, [az, alt][i], 1e-12));
});

test('matrices: a turn and its flip undo each other', () => {
  const m = mul(camera(1, 0.4), horizon(47.5, 2));
  mul(m, flip(m)).forEach((v, i) => near(v, i % 4 === 0 ? 1 : 0, 1e-12));
});

test('the flat picture and the sphere are the same thing', () => {
  for (const v of [[0, 0, 1], [0.6, 0, 0.8], [-0.36, 0.48, 0.8], [0.6, 0.64, -0.48]]) {
    sphere(flat(v)).forEach((x, i) => near(x, v[i], 1e-12));
  }
  assert.deepEqual(flat([0, 0, 1]), [0, 0]);
  near(flat([1, 0, 0])[0], 2, 1e-12, 'a quarter turn away');
  assert.ok(BEHIND < 0);
});

test('the field of view fits in a square as large as the picture', () => {
  assert.equal(zoomOf(100, 1400, 350), zoomOf(100, 700, 700));
  const zoom = zoomOf(100, 700, 700);
  const edge = flat([Math.sin((50 * Math.PI) / 180), 0, Math.cos((50 * Math.PI) / 180)])[0] * zoom;
  near(edge, 350, 1e-9);
});

test('the best night for Sirius over Budapest is a winter evening, and the Southern Cross never rises there', () => {
  const place = { year: 2026, east: 19.04, latitude: 47.5, zone: 1 };
  const { day, minutes } = bestNight(place, starAt(STARS, SIRIUS, 26).to);
  assert.ok(day < 75 || day > 330, `day ${day}`);
  assert.ok(minutes >= 19 * 60 && minutes <= 23 * 60, `minutes ${minutes}`);
  const { sun, ground } = sceneOf({ ...place, day: day + (minutes / 60 - 1) / 24, az: 0, alt: 0 });
  assert.ok(sun[2] < -0.25);
  near(Math.asin(apply(ground, starAt(STARS, SIRIUS, 26).to)[2]) * DEG, 90 - 47.5 - 16.7, 1.5, 'as high as it gets');
  assert.equal(bestNight(place, [-0.05, -0.45, -0.89]), null);
  assert.equal(bestNight({ ...place, latitude: 89 }, [0, 0, -1]), null);
});

test('the slider of years: fine around today, the whole span at its ends', () => {
  assert.equal(yearsOf(0), 0);
  near(yearsOf(1), SPAN, 1e-6);
  near(yearsOf(-1), -SPAN, 1e-6);
  near(yearsOf(0.1), 30, 1);
  for (const y of [-180000, -4586, -3, 0, 74, 13590, 200000]) near(yearsOf(slideOf(y)), y, 1e-6);
});

test('lengths of time are rounded the way people say them', () => {
  assert.deepEqual([7, 187, 4586, 13590, 101234, -4586].map(round), [7, 187, 4600, 13600, 101000, 4600]);
});
