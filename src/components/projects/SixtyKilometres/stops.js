// The stops one can step through: every station of the road and every mark of
// the last 40 cm, in one line, and where our knowledge of each comes from.
import { FUTURE, KM, PAST, atOf, back } from './road.js';
import { CUT, LONG, SHORT } from './board.js';

// Between two stations so close that the film would only flash it.
const ROCKS = { id: 'rocks', years: 4.567e9, km: KM - back(4.567e9) };
const onBoard = [...LONG, ...SHORT].map(({ id, years }) => ({ id, years, km: KM - back(years) }));
const had = new Set([...LONG, ...SHORT].map((s) => s.id));

export const STOPS = [
  ...[...PAST.filter((s) => !had.has(s.id)), ROCKS, ...onBoard].sort((a, b) => b.years - a.years).map((s) => ({ ...s, ahead: false, board: KM - s.km < CUT })),
  ...FUTURE.map((s) => ({ ...s, ahead: true, board: false })),
];

/** Where the car has to be to see a stop. */
export const placeOf = (stop) => (stop.board ? 1 : stop.ahead ? Math.min(2, Math.max(1, atOf(stop.km)) + 0.0005) : atOf(stop.km));

/** The stops before and after the one that is told now, or after a place of the road if none is. */
export function around(id, km, ahead) {
  const i = STOPS.findIndex((s) => s.id === id);
  if (i >= 0) return { i, prev: STOPS[i - 1], next: STOPS[i + 1] };
  const n = STOPS.findIndex((s) => (s.ahead && !ahead ? true : s.ahead === ahead && s.km > km));
  const next = n < 0 ? STOPS.length : n;
  return { i: -1, prev: STOPS[next - 1], next: STOPS[next] };
}

const doi = (id) => `https://doi.org/${id}`;
const wiki = (page) => `https://en.wikipedia.org/wiki/${page}`;
export const SOURCES = {
  start: [['Astronomy & Astrophysics, 2020', doi('10.1051/0004-6361/201833910')]],
  light: [['The Astrophysical Journal, 2009', doi('10.1088/0004-637X/707/2/916')]],
  dark: [['Reports on Progress in Physics, 2012', doi('10.1088/0034-4885/75/8/086901')]],
  stars: [['Annual Review of Astronomy and Astrophysics, 2023', doi('10.1146/annurev-astro-071221-053453')]],
  galaxies: [['Nature, 2024', doi('10.1038/s41586-024-07860-9')]],
  half: [['Annual Review of Astronomy and Astrophysics, 2014', doi('10.1146/annurev-astro-081811-125615')]],
  rocks: [['Science, 2012', doi('10.1126/science.1226919')]],
  earth: [['Science Advances, 2017', doi('10.1126/sciadv.1602365')]],
  water: [['Nature, 2001', doi('10.1038/35051550')]],
  life: [['Nature Communications, 2017', doi('10.1038/ncomms15263')]],
  oxygen: [['PNAS, 2020', doi('10.1073/pnas.2003090117')]],
  cambrian: [['Terra Nova, 2018', doi('10.1111/ter.12368')]],
  plants: [['New Phytologist, 2010', doi('10.1111/j.1469-8137.2010.03433.x')]],
  dinos: [['Science, 2011', doi('10.1126/science.1198467')]],
  impact: [['Science, 2010', doi('10.1126/science.1177265')]],
  mammals: [['Science, 2019', doi('10.1126/science.aay2268')]],
  homo: [['Science, 2015', doi('10.1126/science.aaa1343')], ['PNAS, 2012', doi('10.1073/pnas.1117620109')], ['Nature, 2025', doi('10.1038/s41586-025-09855-6')]],
  sapiens: [['Nature, 2017', doi('10.1038/nature22336')]],
  hand: [['Nature, 2026', doi('10.1038/s41586-025-09968-y')]],
  picture: [['Nature, 2024', doi('10.1038/s41586-024-07541-7')]],
  neander: [['Nature, 2014', doi('10.1038/nature13621')]],
  ice: [['Science, 2009', doi('10.1126/science.1172873')]],
  farming: [['Current Anthropology, 2011', doi('10.1086/659307')]],
  writing: [['Wikipedia', wiki('Proto-cuneiform')]],
  one: [['Wikipedia', wiki('Anno_Domini')]],
  crown: [['Wikipedia', wiki('Holy_Crown_of_Hungary')]],
  print: [['Wikipedia', wiki('Gutenberg_Bible')]],
  steam: [['NOAA', 'https://gml.noaa.gov/aggi/aggi.html'], ['IPCC, 2021', 'https://www.ipcc.ch/report/ar6/wg1/chapter/summary-for-policymakers/']],
  lifetime: [['Our World in Data', 'https://ourworldindata.org/life-expectancy']],
  next: [['Nature, 2016', doi('10.1038/nature16494')]],
  ocean: [['Nature, 2013', doi('10.1038/nature12827')]],
  desert: [['International Journal of Astrobiology, 2012', doi('10.1017/S147355041200047X')]],
  swell: [['The Astrophysical Journal, 1993', doi('10.1086/173407')]],
  swallow: [['Monthly Notices of the RAS, 2008', doi('10.1111/j.1365-2966.2008.13022.x')]],
  ember: [['Nature, 2019', doi('10.1038/s41586-018-0791-x')]],
  balaton: [['The Astrophysical Journal, 1997', doi('10.1086/304125')]],
};
