// The Sun, the Moon and the planets among the stars, good to a fraction of a
// degree between 3000 BC and AD 3000.
//
// Planets: Keplerian elements and their rates per century from the "Approximate
// Positions of the Planets" of JPL Solar System Dynamics (E. M. Standish),
// tables 2a and 2b, https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Moon: the largest terms of the series in Jean Meeus, Astronomical Algorithms,
// chapter 47; brightness of the planets: chapter 41 of the same book.
import { apply, dot, flip, tiltOf } from './astro.js';

const RAD = Math.PI / 180;
const TILT = 23.43928 * RAD; // of the ecliptic of 2000 to its equator
const AU = 149597870.7; // km
const EARTH = 6378.14; // km
export const MOON = 1737.4; // km

// a (au), e, I, L, longitude of perihelion, of the node (degrees), then the change of each in a century
const ORBITS = {
  mercury: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819, 0.00000000, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182],
  venus: [0.72332102, 0.00676399, 3.39777545, 181.97970850, 131.76755713, 76.67261496, -0.00000026, -0.00005107, 0.00043494, 58517.81560260, 0.05679648, -0.27274174],
  earth: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389, -0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.31795260, -0.24123856],
  mars: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984, 0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431],
  jupiter: [5.20248019, 0.04853590, 1.29861416, 34.33479152, 14.27495244, 100.29282654, -0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619],
  saturn: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702, -0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002],
  uranus: [19.18797948, 0.04685740, 0.77298127, 314.20276625, 172.43404441, 73.96250215, -0.00020455, -0.00001550, -0.00180155, 428.49512595, 0.09266985, 0.05739699],
  neptune: [30.06952752, 0.00895439, 1.77005520, 304.22289287, 46.68158724, 131.78635853, 0.00006447, 0.00000818, 0.00022400, 218.46515314, 0.01009938, -0.00606302],
};
// what the slow giants add to their mean anomaly: b T^2 + c cos(f T) + s sin(f T)
const EXTRA = {
  jupiter: [-0.00012452, 0.06064060, -0.35635438, 38.35125000], saturn: [0.00025899, -0.13434469, 0.87320147, 38.35125000],
  uranus: [0.00058331, -0.97731848, 0.17689245, 7.67025000], neptune: [-0.00041348, 0.68346318, -0.10162547, 7.67025000],
};
// brightness at 1 au from the Sun and the Earth, and how it fades with the phase angle (degrees)
const SHINE = {
  mercury: [-0.42, 0.0380, -0.000273, 0.000002], venus: [-4.40, 0.0009, 0.000239, -0.00000065], mars: [-1.52, 0.016, 0, 0],
  jupiter: [-9.40, 0.005, 0, 0], saturn: [-8.88, 0, 0, 0], uranus: [-7.19, 0, 0, 0], neptune: [-6.87, 0, 0, 0],
};
export const PLANETS = Object.keys(SHINE);

/** Where a planet is around the Sun, in au (equator of 2000); t in centuries from 2000. */
export function orbit(id, t) {
  const o = ORBITS[id];
  const [a, e, tilt, mean, peri, node] = [0, 1, 2, 3, 4, 5].map((k) => o[k] + o[k + 6] * t);
  const [b, c, s, f] = EXTRA[id] ?? [0, 0, 0, 0];
  const anomaly = (((mean - peri + b * t * t + c * Math.cos(f * t * RAD) + s * Math.sin(f * t * RAD)) % 360) + 540) % 360 - 180;
  let E = anomaly * RAD;
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - anomaly * RAD) / (1 - e * Math.cos(E)); // Kepler's equation
  const [x, y] = [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)];
  const [w, n, i] = [(peri - node) * RAD, node * RAD, tilt * RAD];
  const [cw, sw, cn, sn, ci, si] = [Math.cos(w), Math.sin(w), Math.cos(n), Math.sin(n), Math.cos(i), Math.sin(i)];
  const ex = (cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y;
  const ey = (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y;
  const ez = sw * si * x + cw * si * y;
  return [ex, ey * Math.cos(TILT) - ez * Math.sin(TILT), ey * Math.sin(TILT) + ez * Math.cos(TILT)];
}

// The Moon: multiples of D, M, M', F and the coefficients of the longitude (1e-6 degree) and the distance (m)
const WAVES = [
  [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379],
];
// and of the latitude (1e-6 degree)
const NODS = [
  [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359],
];

/** The Moon from the centre of the Earth: longitude and latitude on the ecliptic of date (radians) and distance (km). */
export function moon(t) {
  const [t2, t3, t4] = [t * t, t * t * t, t * t * t * t];
  const mean = 218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841 - t4 / 65194000;
  const D = (297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868 - t4 / 113065000) * RAD;
  const M = (357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000) * RAD;
  const M1 = (134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699 - t4 / 14712000) * RAD;
  const F = (93.2720950 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000 + t4 / 863310000) * RAD;
  const round = 1 - 0.002516 * t - 0.0000074 * t2; // the Earth's orbit is getting rounder
  let [lon, far, lat] = [0, 0, 0];
  for (const [d, m, m1, f, l, r] of WAVES) {
    const angle = d * D + m * M + m1 * M1 + f * F;
    const less = round ** Math.abs(m);
    lon += l * less * Math.sin(angle);
    far += r * less * Math.cos(angle);
  }
  for (const [d, m, m1, f, b] of NODS) lat += b * round ** Math.abs(m) * Math.sin(d * D + m * M + m1 * M1 + f * F);
  return { lon: (mean + lon / 1e6) * RAD, lat: (lat / 1e6) * RAD, km: 385000.56 + far / 1000 };
}

/** Seconds by which the clocks of the turning Earth are behind the steady time of the orbits (Morrison and Stephenson). */
export const lag = (year) => -20 + 32 * ((year - 1820) / 100) ** 2;

/**
 * The Sun, the Moon and the planets as seen from a place on the Earth.
 * @param scene from sceneOf() with `exact`: days, when, tilted, turned
 * @param {number} latitude degrees
 * @returns {{id: string, to: number[], au: number, mag?: number, lit?: number}[]} `to` is the direction in J2000,
 *   `lit` the lit part of the Moon's disc; the Sun is first, the Moon second
 */
export function solarSystem({ days, when, tilted, turned }, latitude) {
  const t = (days + lag(when) / 86400) / 36525;
  const earth = orbit('earth', t);
  const unit = (v) => {
    const d = Math.hypot(...v);
    return { to: v.map((x) => x / d), au: d };
  };
  const sun = { id: 'sun', ...unit(earth.map((v) => -v)) };

  const { lon, lat, km } = moon(t);
  const tilt = tiltOf(when); // the series is counted on the ecliptic of date
  const seen = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  const centre = [seen[0], seen[1] * Math.cos(tilt) - seen[2] * Math.sin(tilt), seen[1] * Math.sin(tilt) + seen[2] * Math.cos(tilt)].map((v) => v * km); // equator of date
  const lit = (1 - dot(unit(centre).to, apply(tilted, sun.to))) / 2;
  const f = latitude * RAD;
  const here = [Math.cos(f) * Math.cos(turned), Math.cos(f) * Math.sin(turned), Math.sin(f)].map((v) => v * EARTH);
  const from = unit(apply(flip(tilted), centre.map((v, k) => v - here[k])));
  const list = [sun, { id: 'moon', to: from.to, au: from.au / AU, lit }];

  for (const id of PLANETS) {
    const p = orbit(id, t);
    const r = Math.hypot(...p);
    const body = unit(p.map((v, k) => v - earth[k]));
    const phase = Math.acos(Math.max(-1, Math.min(1, (r * r + body.au * body.au - sun.au * sun.au) / (2 * r * body.au)))) / RAD;
    const [base, a, b, c] = SHINE[id];
    list.push({ id, ...body, mag: base + 5 * Math.log10(r * body.au) + a * phase + b * phase ** 2 + c * phase ** 3 });
  }
  return list;
}
