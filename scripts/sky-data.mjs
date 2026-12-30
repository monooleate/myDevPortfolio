// Builds the star data of the "sky through time" lab page. Run by hand, the
// two files it writes are committed:
//
//   node scripts/sky-data.mjs [hygdata_v41.csv] [western/index.json]
//
// Without arguments both sources are downloaded.
//
//   HYG 4.1 star catalogue, David Nash, CC BY-SA 4.0   https://www.astronexus.com/projects/hyg
//   Stellarium "western" sky culture, CC BY-SA         https://github.com/Stellarium/stellarium-skycultures
//
// stars.bin   8 float32 per star, brightest first: x y z (parsec, J2000 equator),
//             vx vy vz (parsec per year), absolute magnitude, B-V colour
// stars.json  names, Bayer letters and constellation of the stars, and the
//             lines of the constellations as indices into stars.bin
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const HYG = 'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv';
const LINES = 'https://raw.githubusercontent.com/Stellarium/stellarium-skycultures/master/western/index.json';
const OUT = fileURLToPath(new URL('../src/components/projects/SkyTime/', import.meta.url));
const SEEN = 6.5; // the faintest star a good eye sees in a dark place
const SPAN = 200000; // years each way, as far as the precession model goes
const UNKNOWN = 100000; // HYG's distance of a star whose parallax is not known

const load = async (path, url) => (path ? readFile(path, 'utf8') : (await fetch(url)).text());

function cells(line) {
  const out = [];
  let cell = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) {
      out.push(cell);
      cell = '';
    } else cell += ch;
  }
  out.push(cell);
  return out;
}

const [csv, western] = await Promise.all([load(process.argv[2], HYG), load(process.argv[3], LINES)]);
const rows = csv.split(/\r?\n/).filter(Boolean);
const head = cells(rows[0]);
const col = Object.fromEntries(head.map((name, i) => [name, i]));
const num = (row, name) => Number(row[col[name]]);

const all = [];
for (const line of rows.slice(1)) {
  const row = cells(line);
  if (row[col.id] === '0') continue; // the Sun
  const far = num(row, 'dist') >= UNKNOWN;
  const p = ['x', 'y', 'z'].map((k) => num(row, k));
  const v = far ? [0, 0, 0] : ['vx', 'vy', 'vz'].map((k) => num(row, k));
  const dist = Math.hypot(...p);
  if (!(dist > 0)) continue;
  const mag = num(row, 'mag');
  all.push({ hip: Number(row[col.hip]) || 0, name: row[col.proper], bayer: row[col.bayer], con: row[col.con], p, v, mag, abs: mag - 5 * Math.log10(dist / 10), ci: row[col.ci] === '' ? 0.6 : num(row, 'ci'), far, rv: num(row, 'rv') });
}

/** The brightest it gets within the span, and when. */
function peak(s) {
  const vv = s.v[0] ** 2 + s.v[1] ** 2 + s.v[2] ** 2;
  const t = vv ? Math.max(-SPAN, Math.min(SPAN, -(s.p[0] * s.v[0] + s.p[1] * s.v[1] + s.p[2] * s.v[2]) / vv)) : 0;
  const d = Math.hypot(...s.p.map((x, i) => x + s.v[i] * t));
  return { t, d, mag: s.abs + 5 * Math.log10(d / 10) };
}

const figures = JSON.parse(western).constellations.map((c) => ({ id: c.iau, lines: c.lines.map((line) => line.filter((hip) => typeof hip === 'number')) })); // 'thin' and the like only style a line
const inLines = new Set(figures.flatMap((c) => c.lines.flat()));
const byHip = new Map();
for (const s of all) if (s.hip && (!byHip.has(s.hip) || byHip.get(s.hip).mag > s.mag)) byHip.set(s.hip, s);

const comers = all.filter((s) => s.mag > SEEN && !s.far && s.rv !== 0 && peak(s).mag <= SEEN - 0.5);
console.log(`not seen today, but brighter than ${SEEN - 0.5} at some time: ${comers.length}`);
for (const s of comers.sort((a, b) => peak(a).mag - peak(b).mag).slice(0, 12)) {
  const { t, d, mag } = peak(s);
  console.log(`  HIP ${s.hip} ${s.name || ''}: ${s.mag} today, ${mag.toFixed(2)} in ${Math.round(t)} years at ${d.toFixed(2)} pc`);
}

const picked = new Set(all.filter((s) => s.mag <= SEEN));
for (const s of comers) picked.add(s);
for (const hip of inLines) {
  if (!byHip.has(hip)) throw new Error(`HIP ${hip} of a constellation line is not in the catalogue`);
  picked.add(byHip.get(hip));
}
const stars = [...picked].sort((a, b) => a.mag - b.mag);
const index = new Map(stars.map((s, i) => [s, i]));

const bin = new Float32Array(stars.length * 8);
stars.forEach((s, i) => bin.set([...s.p, ...s.v, s.abs, s.ci], i * 8));

const cons = [...new Set(all.map((s) => s.con).filter(Boolean))].sort();
const GREEK = { Alp: 'α', Bet: 'β', Gam: 'γ', Del: 'δ', Eps: 'ε', Zet: 'ζ', Eta: 'η', The: 'θ', Iot: 'ι', Kap: 'κ', Lam: 'λ', Mu: 'μ', Nu: 'ν', Xi: 'ξ', Omi: 'ο', Pi: 'π', Rho: 'ρ', Sig: 'σ', Tau: 'τ', Ups: 'υ', Phi: 'φ', Chi: 'χ', Psi: 'ψ', Ome: 'ω' };
const letter = (bayer) => { // 'Pi-3' -> 'π3'
  const [name, n = ''] = bayer.split('-');
  if (!GREEK[name]) throw new Error(`Unknown Bayer letter "${bayer}"`);
  return GREEK[name] + n;
};
const named = (id) => cons.find((c) => c.toLowerCase() === id.toLowerCase()) ?? id; // Stellarium writes Tra, the catalogue TrA
const json = {
  count: stars.length,
  cons,
  of: stars.map((s) => cons.indexOf(s.con)),
  names: stars.flatMap((s, i) => (s.name ? [[i, s.name]] : [])),
  bayer: stars.flatMap((s, i) => (s.bayer ? [[i, letter(s.bayer)]] : [])),
  figures: figures.map((c) => ({ id: named(c.id), lines: c.lines.map((line) => line.map((hip) => index.get(byHip.get(hip)))) })),
};

await writeFile(`${OUT}stars.bin`, Buffer.from(bin.buffer));
await writeFile(`${OUT}stars.json`, `${JSON.stringify(json)}\n`);
console.log(`${stars.length} stars (${stars.filter((s) => s.far).length} without a distance), ${cons.length} constellations in the catalogue, ${figures.length} figures: ${figures.map((c) => c.id).sort().join(' ')}`);
if (json.figures.some((c) => !cons.includes(c.id))) throw new Error('A figure has no constellation in the catalogue');
console.log(`stars.bin ${bin.byteLength} bytes, stars.json ${JSON.stringify(json).length} bytes`);
for (const name of ['Sirius', 'Polaris', 'Thuban', 'Vega', "Barnard's Star", 'Arcturus', 'Dubhe', 'Alkaid']) {
  const s = stars.find((x) => x.name === name);
  if (s) console.log(name, index.get(s), JSON.stringify([...s.p, ...s.v, Number(s.abs.toFixed(3))]));
}
