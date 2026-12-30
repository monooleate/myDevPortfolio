// The model of the page: 60 km of road for the age of the universe. The road is
// the real main road 7 from Budapest towards Lake Balaton.
import { TURNS } from './headings.js';

export const AGE = 13.787e9; // years, Planck 2018
export const KM = 60;
export const PER_KM = AGE / KM; // years in one kilometre
export const END = 107; // where the road reaches the Balaton
export const REST = 6e-4; // km left where the car stops: from here the last 40 cm are lifted out
export const THIS_YEAR = new Date().getFullYear();

/** Kilometres between today and something that happened so many years ago. */
export const back = (years, whole = KM) => (years / AGE) * whole;
export const yearsLeft = (km) => (KM - km) * PER_KM;

/** The stations of the past, by age in years. */
export const PAST = [
  ['start', AGE], ['light', AGE - 380000], ['dark', AGE - 6e6], ['stars', AGE - 250e6], ['galaxies', AGE - 900e6], ['half', AGE / 2], ['rocks', 4.72e9],
  ['earth', 4.54e9], ['water', 4.404e9], ['life', 3.5e9], ['oxygen', 2.43e9], ['cambrian', 538.8e6], ['plants', 470e6],
  ['dinos', 233e6], ['impact', 66e6], ['mammals', 60e6], ['homo', 2.78e6], ['sapiens', 315000], ['hand', 67800],
  ['farming', 12000], ['writing', THIS_YEAR + 3400], ['one', THIS_YEAR], ['steam', THIS_YEAR - 1776], ['lifetime', 80],
].map(([id, years]) => ({ id, years, km: KM - back(years) }));
/** And of the future, by years from now. */
export const FUTURE = [['next', 0], ['ocean', 1e9], ['desert', 1.8e9], ['swell', 5e9], ['swallow', 7.6e9], ['ember', 8.2e9], ['balaton', (103.5 - KM) * PER_KM]]
  .map(([id, years]) => ({ id, years: -years, km: KM + back(years) }));
export const STATIONS = [...PAST, ...FUTURE];
export const stationAt = (km, ahead) => {
  const list = ahead ? FUTURE : PAST;
  return list.findLast((s) => s.km <= km + 1e-9) ?? list[0];
};

/** Where road 7 passes the towns, km from the 0 km stone. */
export const TOWNS = [['Budapest', 1.4], ['Diósd', 15.4], ['Érd', 19.3], ['Tárnok', 24.7], ['Martonvásár', 33], ['Baracska', 37], ['Kápolnásnyék', 45.2],
  ['Velence', 46.6], ['Gárdony', 50.6], ['Dinnyés', 55.7], ['Székesfehérvár', 67.3], ['Szabadbattyán', 82.5], ['Polgárdi', 90.9], ['Lepsény', 99.3], ['Balatonvilágos', 106.1]]
  .map(([name, km]) => ({ name, km }));

// ---- the journey: at = 0..1 from the Big Bang to today, 1..2 from today to the lake ----
const A = 0.095; // until here the first 600 m, ever faster
const B = 0.59; // until here at an even pace, after it ever slower
const S = 0.92; // here the car has stopped, and the last piece is lifted out
const Q = 0.12; // share of the slow part in which it brakes
const M = 1 / (1 - Q / 2);
const brake = (t) => (t < 1 - Q ? M * t : 1 - (M * (1 - t) ** 2) / (2 * Q));
const unbrake = (g) => (g < M * (1 - Q) ? g / M : 1 - Math.sqrt((2 * Q * (1 - g)) / M));
const FROM = 0.0002;
const SLOW = 0.6;
const LAST = 2.5;
const F = 0.3;
const DAWN = 0.001;
const power = (a, b, t) => a * (b / a) ** t;
const share = (a, b, v) => Math.log(v / a) / Math.log(b / a);

export function kmAt(at) {
  if (at <= 0) return 0;
  if (at < A) return power(FROM, SLOW, at / A);
  if (at < B) return SLOW + ((at - A) / (B - A)) * (KM - LAST - SLOW);
  if (at < S) return KM - power(LAST, REST, brake((at - B) / (S - B)));
  if (at <= 1) return KM - REST;
  const t = Math.min(1, at - 1);
  return KM + (t < F ? power(DAWN, LAST, t / F) : LAST + ((t - F) / (1 - F)) * (END - KM - LAST));
}
export function atOf(km) {
  if (km <= FROM) return 0;
  if (km < SLOW) return A * share(FROM, SLOW, km);
  if (km < KM - LAST) return A + ((km - SLOW) / (KM - LAST - SLOW)) * (B - A);
  if (km < KM - REST * (1 + 1e-9)) return B + (S - B) * unbrake(share(LAST, REST, KM - km));
  if (km <= KM) return S;
  const over = Math.min(END - KM, km - KM);
  return 1 + (over < LAST ? Math.max(0, F * share(DAWN, LAST, Math.max(DAWN, over))) : F + ((over - LAST) / (END - KM - LAST)) * (1 - F));
}

/** How far the lifting out of the last piece has got, 0..1. */
export const foldOf = (at) => (at > 1 ? 0 : Math.max(0, (at - S) / (1 - S)));

export const VIEW = 17.5; // near today it is always this far ahead
/** Road widths (half) per kilometre: near today we look ever closer. */
export const scaleAt = (km, base) => Math.max(base, VIEW / Math.max(REST, Math.abs(KM - km)));

// ---- the bends ----
const STEP = 0.1;
const sums = [0]; // sum of the headings, in radians
{
  let h = 0;
  TURNS.split(' ').forEach((d, i) => {
    h += Number(d);
    sums.push(sums[i] + (h * Math.PI) / 180);
  });
}
const count = sums.length - 1;
const area = (km) => {
  const v = km / STEP;
  if (v <= 0) return v * sums[1];
  if (v >= count) return sums[count] + (v - count) * (sums[count] - sums[count - 1]);
  const i = Math.floor(v);
  return sums[i] + (v - i) * (sums[i + 1] - sums[i]);
};
/** Mean heading of the road between two places, radians from north. */
export const heading = (from, to) => (area(to) - area(from)) / ((to - from) / STEP);

export const DEPTH = 66; // how far we see, in half road widths
export const POINTS = 96;
export const depthOf = (i) => DEPTH * (i / (POINTS - 1)) ** 2;
const STEEP = 1.05; // a road turning back would hide itself

/** How far the road is to the side at each depth, seen from the car. */
export function bendAt(km, scale, out = new Float32Array(POINTS)) {
  const wide = Math.max(0.06, 1.7 / scale);
  const ahead = heading(km - wide, km + 2 * wide);
  let x = 0;
  out[0] = 0;
  for (let i = 1; i < POINTS; i++) {
    const near = depthOf(i - 1);
    const far = depthOf(i);
    const mid = km + (near + far) / 2 / scale;
    const half = Math.max(wide, (far - near) / 2 / scale);
    x += Math.tan(Math.max(-STEEP, Math.min(STEEP, heading(mid - half, mid + half) - ahead))) * (far - near);
    out[i] = x;
  }
  return out;
}
export function sideAt(bend, depth) {
  const v = Math.sqrt(Math.min(DEPTH, Math.max(0, depth)) / DEPTH) * (POINTS - 1);
  const i = Math.min(POINTS - 2, Math.floor(v));
  return bend[i] + (v - i) * (bend[i + 1] - bend[i]);
}

/** The line of the road from above, in km, for the map. */
export const LINE = (() => {
  const list = [[0, 0]];
  for (let i = 0; i < count; i++) {
    const h = sums[i + 1] - sums[i];
    const [x, y] = list[i];
    list.push([x + Math.sin(h) * STEP, y - Math.cos(h) * STEP]);
  }
  return list;
})();
export const pointAt = (km) => LINE[Math.max(0, Math.min(count, Math.round(km / STEP)))];

/** A length in the unit that suits it. */
export function inUnit(km) {
  const m = km * 1000;
  if (m >= 1000) return { unit: 'km', value: km, digits: km < 100 ? 1 : 0 };
  if (m >= 1) return { unit: 'm', value: m, digits: m < 20 ? 1 : 0 };
  if (m >= 0.0995) return { unit: 'cm', value: m * 100, digits: 0 };
  if (m >= 0.01) return { unit: 'cm', value: m * 100, digits: 1 };
  if (m >= 0.0001) return { unit: 'mm', value: m * 1000, digits: m < 0.001 ? 2 : 1 };
  return { unit: 'µm', value: m * 1e6, digits: 0 };
}
