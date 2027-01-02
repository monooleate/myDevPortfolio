// The sky of any night within 200 000 years: where the stars are, how the
// Earth's axis points, and how all of it lands on the screen.
//
// Frames, all right-handed unit vectors:
//   J2000    the catalogue: x to the equinox of 2000, z to the pole of 2000
//   of date  the same with the equinox and pole of the chosen year
//   horizon  x east, y north, z up
//   camera   x right, y up, z into the screen
// Matrices are 9 numbers in rows; apply(m, v) turns v from the frame on the
// right of the name to the frame on the left.

export const SPAN = 200000; // years each way: the range of the precession model
export const EPOCH = 2000; // the year of the catalogue
export const YEAR = 365.2422; // days from one spring to the next
export const KNOWN = 3000; // years around year 0 in which real dates are counted, and the planets can be told
const RAD = Math.PI / 180;
const TURN = 2 * Math.PI;
const ARCSEC = RAD / 3600;

export const apply = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
export const mul = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
export const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const d = Math.hypot(...v);
  return [v[0] / d, v[1] / d, v[2] / d];
};
/** Angle between two unit vectors, in degrees. */
export const apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / RAD;

// ---- precession -------------------------------------------------------------
// Vondrák, Capitaine and Wallace (2011): New precession expressions, valid for
// long time intervals. Coefficients as in ERFA (eraLtpequ, eraLtpecl), which is
// derived from the IAU SOFA library. Arc seconds; periods in centuries.
const EQUATOR = {
  poly: [[5453.282155, 0.4252841, -0.00037173, -0.000000152], [-73750.930350, -0.7675452, -0.00018725, 0.000000231]],
  waves: [
    [256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698],
    [274.20, 2600.009459, 1251.136893, 1251.296102, -2219.534038], [241.45, 2755.175630, -1102.212834, -1257.950837, -2523.969396],
    [2309.00, -167.659835, -2660.664980, -2966.799730, 247.850422], [492.20, 871.855056, 699.291817, 639.744522, -846.485643],
    [396.10, 44.769698, 153.167220, 131.600209, -1393.124055], [288.90, -512.313065, -950.865637, -445.040117, 368.526116],
    [231.10, -819.415595, 499.754645, 584.522874, 749.045012], [1610.00, -538.071099, -145.188210, -89.756563, 444.704518],
    [620.00, -189.793622, 558.116553, 524.429630, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
    [220.30, 179.516345, -165.405086, -210.157124, -171.330180], [1200.00, -9.814756, 9.344131, -44.919798, -22.899655],
  ],
};
const ECLIPTIC = {
  poly: [[5851.607687, -0.1189000, -0.00028913, 0.000000101], [-1600.886300, 1.1689818, -0.00000020, -0.000000437]],
  waves: [
    [708.15, -5486.751211, -684.661560, 667.666730, -5523.863691], [2309.00, -17.127623, 2446.283880, -2354.886252, -549.747450],
    [1620.00, -617.517403, 399.671049, -428.152441, -310.998056], [492.20, 413.442940, -356.652376, 376.202861, 421.535876],
    [1183.00, 78.614193, -186.387003, 184.778874, -36.776172], [622.00, -180.732815, -316.800070, 335.321713, -145.278396],
    [882.00, -87.676083, 198.296701, -185.138669, -34.744450], [547.00, 46.140315, 101.135679, -120.972830, 22.885731],
  ],
};
const TILT = 84381.406 * ARCSEC; // of the Earth's axis in 2000

function series({ poly, waves }, year) {
  const t = (year - EPOCH) / 100;
  let a = 0;
  let b = 0;
  for (const [period, ca, cb, sa, sb] of waves) {
    const angle = (TURN * t) / period;
    a += Math.cos(angle) * ca + Math.sin(angle) * sa;
    b += Math.cos(angle) * cb + Math.sin(angle) * sb;
  }
  let power = 1;
  for (let i = 0; i < 4; i++) {
    a += poly[0][i] * power;
    b += poly[1][i] * power;
    power *= t;
  }
  return [a * ARCSEC, b * ARCSEC];
}

/** Where the Earth's axis points in that year (J2000). */
export function poleOfEquator(year) {
  const [x, y] = series(EQUATOR, year);
  return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
}

/** The pole of the Earth's orbit in that year (J2000). */
export function poleOfEcliptic(year) {
  const [p, q] = series(ECLIPTIC, year);
  const w = Math.sqrt(Math.max(0, 1 - p * p - q * q));
  return [p, -q * Math.cos(TILT) - w * Math.sin(TILT), -q * Math.sin(TILT) + w * Math.cos(TILT)];
}

/** of date <- J2000 */
export function precession(year) {
  const pole = poleOfEquator(year);
  const equinox = unit(cross(pole, poleOfEcliptic(year)));
  return [...equinox, ...cross(pole, equinox), ...pole];
}

/** The tilt of the axis in that year, in radians. */
export const tiltOf = (year) => Math.acos(dot(poleOfEquator(year), poleOfEcliptic(year)));

// ---- the clock ---------------------------------------------------------------
// The calendar is tied to the seasons: 1 January is always the same number of
// days after the spring equinox, as the Gregorian calendar intends. Nobody knows
// how the days of a far year will be counted, but its seasons are certain.
const SUN = 280.46646; // mean longitude of the Sun on 1 January 2000 at noon
const MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Days from noon on 1 January 2000 (UT) to a day of a year of our calendar;
 * `day` counts from 1 January 0:00 in a year of 365 days, so 59 is always 1 March.
 */
export function daysOf(year, day) {
  const whole = Math.min(364, Math.max(0, Math.floor(day)));
  let [month, left] = [0, whole];
  while (left >= MONTHS[month]) left -= MONTHS[month++];
  const date = new Date(Date.UTC(2000, month, left + 1));
  date.setUTCFullYear(year);
  return (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000 + (day - whole);
}
const PER_DAY = 360 / YEAR;
const USUAL = 280.354; // the same at midnight on 1 January, averaged over the leap years

/**
 * Mean longitude of the Sun from the equinox of date, in radians. `day` counts
 * from 1 January 0:00 UT. `exact` follows the leap years of our own calendar:
 * right for a date in history, but it makes the sky jump from year to year,
 * and after some thousands of years the calendar leaves the seasons.
 */
export function sunLongitude(year, day, exact = false) {
  const degrees = exact ? SUN + PER_DAY * daysOf(year, day) : USUAL + PER_DAY * day;
  return ((degrees % 360 + 360) % 360) * RAD;
}

/** How far the sky has turned over the meridian of that longitude: local sidereal time, in radians. */
export const sidereal = (year, day, east, exact) => (((sunLongitude(year, day, exact) + Math.PI + TURN * (day % 1) + east * RAD) % TURN) + TURN) % TURN;

/** The Sun among the stars (of date). */
export function sunAt(year, day, exact) {
  const l = sunLongitude(year, day, exact);
  const tilt = tiltOf(year);
  return [Math.cos(l), Math.sin(l) * Math.cos(tilt), Math.sin(l) * Math.sin(tilt)];
}

/** horizon <- of date */
export function horizon(latitude, turned) {
  const [sf, cf, st, ct] = [Math.sin(latitude * RAD), Math.cos(latitude * RAD), Math.sin(turned), Math.cos(turned)];
  return [-st, ct, 0, -sf * ct, -sf * st, cf, cf * ct, cf * st, sf];
}

/** camera <- horizon, looking at an azimuth (from north to east) and an altitude, in radians. */
export function camera(az, alt) {
  const [sa, ca, sh, ch] = [Math.sin(az), Math.cos(az), Math.sin(alt), Math.cos(alt)];
  return [ca, -sa, 0, -sa * sh, -ca * sh, ch, sa * ch, ca * ch, sh];
}

/** Azimuth and altitude of a direction in the horizon frame, in radians. */
export const facing = ([e, n, up]) => [(Math.atan2(e, n) + TURN) % TURN, Math.asin(Math.max(-1, Math.min(1, up)))];

/**
 * Everything the picture of one moment needs.
 * @param {{year: number, day: number, east: number, latitude: number, az: number, alt: number}} at
 *   year: 0 is 1 BC, day: days since 1 January 0:00 UT, east and latitude in degrees
 */
export function sceneOf({ year, day, east, latitude, az, alt, exact }) {
  const when = year + day / YEAR;
  const tilted = precession(when);
  const turned = sidereal(Math.round(year), day, east, exact);
  const local = horizon(latitude, turned);
  const ground = mul(local, tilted); // horizon <- J2000
  const cam = camera(az, alt);
  return { when, years: when - EPOCH, ground, cam, view: mul(cam, ground), sun: apply(local, sunAt(Math.round(year), day, exact)), pole: tilted.slice(6),
    tilted, turned, days: exact ? daysOf(Math.round(year), day) : null };
}

// ---- the stars ---------------------------------------------------------------
/** One star `years` after 2000: its direction (J2000), distance in parsec and brightness. */
export function starAt(stars, i, years) {
  const o = i * 8;
  const x = stars[o] + stars[o + 3] * years;
  const y = stars[o + 1] + stars[o + 4] * years;
  const z = stars[o + 2] + stars[o + 5] * years;
  const dist = Math.hypot(x, y, z);
  return { to: [x / dist, y / dist, z / dist], dist, mag: stars[o + 6] + 5 * Math.log10(dist / 10) };
}

// ---- the screen --------------------------------------------------------------
// Stereographic: circles in the sky stay circles, so the figures keep their
// shape wherever they are in the picture.
export const BEHIND = -0.9; // further back than this nothing is drawn

/** Camera direction -> flat picture, 1 unit is about 1 radian at the middle. */
export const flat = ([x, y, z]) => [(2 * x) / (1 + z), (2 * y) / (1 + z)];

/** Flat picture -> camera direction. */
export function sphere([x, y]) {
  const r = x * x + y * y;
  const z = (4 - r) / (4 + r);
  return [(x * (1 + z)) / 2, (y * (1 + z)) / 2, z];
}

/** Pixels for one unit of the flat picture: `field` degrees fit in a square as large as the picture. */
export const zoomOf = (field, w, h) => Math.sqrt(w * h) / (4 * Math.tan((field * RAD) / 4));

// ---- when to look --------------------------------------------------------------
/**
 * The night of the year when a direction (J2000) stands highest in a dark sky,
 * an evening rather than a dawn: { day, minutes } in local time, or null where
 * it never gets dark or the star never rises.
 */
export function bestNight({ year, east, latitude, zone }, to) {
  const of = apply(precession(year), to);
  const tilt = tiltOf(year);
  let best = null;
  for (let day = 0; day < 365; day += 5) {
    for (let minutes = 0; minutes < 1440; minutes += 10) {
      const ut = day + (minutes / 60 - zone) / 24;
      const local = horizon(latitude, sidereal(year, ut, east));
      const l = sunLongitude(year, ut);
      if (apply(local, [Math.cos(l), Math.sin(l) * Math.cos(tilt), Math.sin(l) * Math.sin(tilt)])[2] > -0.26) continue; // 15 degrees under
      const late = Math.abs(minutes / 60 - 21);
      const score = apply(local, of)[2] - 0.004 * Math.min(late, 24 - late);
      if (!best || score > best.score) best = { day, minutes, score };
    }
  }
  return best && best.score > 0.03 ? { day: best.day, minutes: best.minutes } : null;
}

// ---- the years ---------------------------------------------------------------
// The slider is fine around today and coarse far away: a tenth of it is thirty
// years, all of it two hundred thousand.
const NEAR = 20;
const STEEP = Math.log(SPAN / NEAR + 1);
export const yearsOf = (slide) => Math.sign(slide) * NEAR * (Math.exp(STEEP * Math.abs(slide)) - 1);
export const slideOf = (years) => Math.sign(years) * (Math.log(Math.abs(years) / NEAR + 1) / STEEP);

/** A length of time rounded the way people say it: 4 586 -> 4 600, 101 234 -> 101 000. */
export function round(years) {
  const y = Math.abs(years);
  const step = y >= 20000 ? 1000 : y >= 2000 ? 100 : y >= 200 ? 10 : 1;
  return Math.round(y / step) * step;
}
