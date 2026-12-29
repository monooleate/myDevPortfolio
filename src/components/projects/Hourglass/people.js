// How many people have ever been born, are alive and have died, for any year.
//
// Benchmarks: Toshiko Kaneda and Carl Haub, Population Reference Bureau (2022):
// year, population, people ever born. The last two rows carry it on with the
// births and populations of the UN's World Population Prospects 2024.

export const BENCHMARKS = [
  [-190000, 2, 0],
  [-50000, 2e6, 7856100002],
  [-8000, 5e6, 8993889771],
  [1, 3e8, 55019222125],
  [1200, 4.5e8, 81610565125],
  [1650, 5e8, 94392567578],
  [1750, 7.95e8, 97564499091],
  [1850, 1.265e9, 101610739100],
  [1900, 1.656e9, 104510976956],
  [1950, 2.499e9, 107901175171],
  [2000, 6.149e9, 113966170055],
  [2010, 6.986e9, 115330173460],
  [2022.5, 8.021e9, 117020448575],
  [2027.5, 8.369e9, 117682500000],
];
/** People per second now: 132.5 million births and 63.6 million deaths a year (UN, 2026). */
export const PER_SECOND = { births: 132.5e6 / 31556952, deaths: 63.6e6 / 31556952 };
export const GRAIN = 1e6; // people in one grain of the big picture

// Between two benchmarks the population grows by a steady percentage, and births
// are in proportion to the population.
const parts = BENCHMARKS.slice(1).map(([year, pop, born], i) => {
  const [y0, p0, b0] = BENCHMARKS[i];
  return { y0, p0, b0, years: year - y0, births: born - b0, growth: Math.log(pop / p0) };
});
const pick = (key, value) => {
  let i = 0;
  while (i < parts.length - 1 && parts[i + 1][key] <= value) i++;
  return parts[i];
};
const state = (s, x, born) => {
  const alive = s.p0 * Math.exp(s.growth * x);
  return { year: s.y0 + s.years * x, born, alive, dead: Math.max(0, born - alive) };
};

export function inYear(year) {
  const s = pick('y0', year);
  const x = Math.max(0, (year - s.y0) / s.years);
  return state(s, x, s.b0 + (s.births * Math.expm1(s.growth * x)) / Math.expm1(s.growth));
}

/** The moment when `born` people had been born. */
export function whenBorn(born) {
  const s = pick('b0', born);
  const x = Math.log1p(((born - s.b0) / s.births) * Math.expm1(s.growth)) / s.growth;
  return state(s, x, born);
}

/** The year in which the n-th dead died, taking them in order. */
export function whenDead(n) {
  let low = 0;
  let high = BENCHMARKS[BENCHMARKS.length - 1][2];
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (whenBorn(mid).dead < n) low = mid; else high = mid;
  }
  return whenBorn(high).year;
}

export function yearOf(date) {
  const y = date.getFullYear();
  const start = new Date(y, 0, 1).getTime();
  return y + (date.getTime() - start) / (new Date(y + 1, 0, 1).getTime() - start);
}

// Share of the living who are younger than this (UN, 2025, rounded).
const AGES = [[0, 0], [15, 0.245], [25, 0.4], [31, 0.5], [65, 0.896], [80, 0.98], [105, 1]];
export function younger(years) {
  const age = Math.min(105, Math.max(0, years));
  const i = Math.max(1, AGES.findIndex(([a]) => a >= age));
  const [[a0, s0], [a1, s1]] = [AGES[i - 1], AGES[i]];
  return s0 + ((s1 - s0) * (age - a0)) / (a1 - a0);
}

/** The layers of the sand; the last one is still being laid down. */
export const ERAS = [-8000, 1, 1200, 1750].map((year) => ({ year, dead: inYear(year).dead }));
