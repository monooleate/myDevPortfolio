// Everything that stands beside the road: kilometre stones, towns, trees,
// animals, and the marks of the last metre. Plain 2D drawing over the scene.
import { back, sideAt, END, KM, THIS_YEAR, TOWNS } from './road.js';
import { FONT } from '../lab/canvas.js';

const hash = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',')},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const NEAR = 1.25;
const FAR = 62;

// ---- animals and people, in metres-like units, standing on y = 0, facing right ----
const shape = (d) => (typeof Path2D === 'undefined' ? null : new Path2D(d));
const SHAPES = {
  longneck: [2.4, shape('M-1.75-.42C-1.2-.72-.9-1.12-.25-1.2C.2-1.22.42-1.4.6-1.85C.72-2.18.95-2.42 1.2-2.42C1.36-2.42 1.42-2.34 1.4-2.27C1.3-2.2 1.14-2.22 1.06-2.1C.92-1.86.9-1.2.55-.8L.56 0L.34 0L.3-.62L.12-.6L.1 0L-.12 0L-.16-.6L-.42-.62L-.44 0L-.66 0L-.7-.62L-.84-.55L-.9 0L-1.08 0L-1.04-.62C-1.25-.55-1.5-.45-1.75-.42Z')],
  hunter: [1.25, shape('M-1.3-.72C-.8-.86-.5-1-.1-1C.16-1 .3-1.12.45-1.3C.6-1.42.95-1.38 1.02-1.24C1-1.16.8-1.14.66-1.1C.56-1 .5-.9.44-.8L.56-.7L.46-.68L.34-.76C.26-.66.14-.6.06-.56L.12-.3L.04-.04L.2 0L-.1 0L-.08-.28L-.2-.5L-.3-.28L-.44-.04L-.28 0L-.56 0L-.44-.32L-.42-.62C-.7-.66-1-.7-1.3-.72Z')],
  horned: [1, shape('M-1.05-.45C-.85-.85-.4-.95.05-.88C.2-1.05.38-1.12.5-1.02L.86-1.12L.66-.86L1-.8L.74-.68C.9-.56.86-.42.7-.42C.55-.4.45-.42.38-.5L.34 0L.16 0L.12-.38L-.45-.4L-.5 0L-.7 0L-.7-.5C-.85-.46-.95-.44-1.05-.45Z')],
  mammoth: [1.5, shape('M-.95-.5C-1-1-.75-1.3-.3-1.28C-.05-1.45.2-1.35.3-1.42C.5-1.6.8-1.45.84-1.15C.9-.9.9-.6.95-.38C1-.22 1.12-.26 1.14-.36L1.2-.34C1.2-.12.94-.08.84-.3L.74-.7L.7-.66C.8-.4 1.06-.4 1.22-.6C1.18-.28.76-.24.6-.62L.52-.55L.5 0L.24 0L.22-.4L-.4-.4L-.42 0L-.7 0L-.72-.45L-.88 0L-.94 0Z')],
  person: [0.55, shape('M0-1.72C.13-1.72.16-1.5.06-1.44C.2-1.4.2-1.2.2-1L.3-.82L.24-.78L.12-.96L.1-.72L.2-.02L.08 0L0-.6L-.12 0L-.24-.02L-.12-.7L-.14-1.1L-.22-.8L-.3-.82L-.2-1.3C-.18-1.4-.1-1.43-.06-1.44C-.16-1.5-.13-1.72 0-1.72Z')],
};
const RED = [1, 0.62, 0.3];
// left: km before today
const ANIMALS = [
  ...[0.92, 0.9, 0.7, 0.69, 0.5, 0.42, 0.4, 0.385, 0.33].map((left, i) => ({ left, kind: 'longneck', x: -5.2 - 3.4 * hash(i), size: 0.7 + 0.3 * hash(i + 3), face: i % 3 ? 1 : -1 })),
  ...[0.8, 0.58, 0.36, 0.312].map((left, i) => ({ left, kind: 'hunter', x: 2.6 + 1.6 * hash(i + 9), size: 1, face: -1 })),
  ...[0.46, 0.35, 0.345].map((left, i) => ({ left, kind: 'horned', x: 2.7 + 2 * hash(i + 19), size: 1, face: i % 2 ? 1 : -1 })),
  ...[0.0215, 0.021, 0.0195, 0.0082].map((left, i) => ({ left, kind: 'mammoth', x: 2.8 + 2.4 * hash(i + 29), size: 0.8 + 0.3 * hash(i), face: -1 })),
  ...[0.0092, 0.00905, 0.0089, 0.0058, 0.0057].map((left, i) => ({ left, kind: 'person', x: -2 - 0.9 * hash(i + 40), size: 0.85 + 0.2 * hash(i), face: i % 2 ? 1 : -1 })),
  { left: 0.0091, kind: 'fire', x: -2.35, size: 1 },
  { left: 0.00575, kind: 'fire', x: -2.7, size: 0.9 },
];

function tree(g, S, seed, tall, colour) {
  g.fillStyle = colour;
  if (tall) { // a conifer
    const h = (2 + 1.5 * hash(seed)) * S;
    const w = h * 0.2;
    g.fillRect(-S * 0.04, -h * 0.2, S * 0.08, h * 0.2);
    g.beginPath();
    g.moveTo(0, -h);
    for (let i = 1; i <= 6; i++) {
      g.lineTo(w * (i / 6) * 1.05, -h * (1 - i * 0.145));
      g.lineTo(w * (i / 6) * 0.6, -h * (1 - i * 0.145) - h * 0.012);
    }
    for (let i = 6; i >= 1; i--) {
      g.lineTo(-w * (i / 6) * 0.6, -h * (1 - i * 0.145) - h * 0.012);
      g.lineTo(-w * (i / 6) * 1.05, -h * (1 - i * 0.145));
    }
    g.fill();
  } else { // a round crown
    const h = (1.1 + 0.9 * hash(seed)) * S;
    g.fillRect(-S * 0.045, -h * 0.5, S * 0.09, h * 0.5);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + seed;
      const r = h * (0.2 + 0.09 * hash(seed + i));
      const x = Math.cos(a) * h * 0.2;
      const y = -h * 0.68 + Math.sin(a) * h * 0.14;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 7);
    }
    g.fill();
  }
}
function fern(g, S, seed, colour) {
  g.strokeStyle = colour;
  g.lineWidth = Math.max(0.8, S * 0.009);
  g.beginPath();
  for (let i = 0; i < 9; i++) { // arching fronds with their leaflets
    const a = (i / 8 - 0.5) * 2.7 + 0.2 * (hash(seed + i * 2) - 0.5);
    const l = S * (0.4 + 0.26 * hash(seed + i));
    const at = (t) => [Math.sin(a) * l * t * (0.55 + 0.6 * t), -l * (1.35 * t - (0.35 + 0.75 * Math.abs(a) * 0.6) * t * t)];
    let [px, py] = [0, 0];
    for (let n = 1; n <= 9; n++) {
      const [x, y] = at(n / 9);
      g.moveTo(px, py);
      g.lineTo(x, y);
      if (S > 14 && n < 9) {
        const leaf = l * 0.17 * (1 - n / 10);
        const turn = Math.atan2(y - py, x - px);
        for (const side of [-1.1, 1.1]) {
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(turn + side) * leaf, y + Math.sin(turn + side) * leaf);
        }
      }
      [px, py] = [x, y];
    }
  }
  g.stroke();
}

/** One row of houses with its towers; units: half road widths. */
function skyline(name, seed, row) {
  const p = [];
  const windows = [];
  let x = 0;
  const box = (w, h, roof) => {
    p.push([x, 0], [x, -h]);
    if (roof) p.push([x + w / 2, -h - roof]);
    p.push([x + w, -h], [x + w, 0]);
    for (let i = 0.14; i < w - 0.1; i += 0.2) for (let j = 0.18; j < h - 0.08; j += 0.24) if (hash(seed + x * 7 + i * 13 + j * 29) > 0.5) windows.push([x + i, -j]);
    x += w;
  };
  const tower = (h, w = 0.34) => {
    p.push([x, 0], [x, -h], [x - 0.05, -h], [x + w * 0.24, -h - 0.22], [x + w * 0.5, -h - 1], [x + w * 0.76, -h - 0.22], [x + w + 0.05, -h], [x + w, -h], [x + w, 0]);
    windows.push([x + w / 2 - 0.05, -h + 0.25]);
    x += w;
  };
  const dome = (w, h) => {
    p.push([x, 0], [x, -h]);
    for (let i = 0; i <= 12; i++) p.push([x + w / 2 - (Math.cos((i / 12) * Math.PI) * w) / 2.3, -h - Math.sin((i / 12) * Math.PI) * w * 0.55]);
    p.push([x + w, -h], [x + w, 0]);
    x += w;
  };
  const block = (w, h) => box(w, h, 0);
  const big = name === 'Budapest' || name === 'Székesfehérvár' || name === 'Érd';
  for (let i = 0; i < (big ? 11 : 8); i++) {
    const r = hash(seed + i * 3.1 + row * 17);
    if (row === 1 && i === 3) {
      if (name === 'Budapest') { block(0.9, 0.9); dome(0.95, 1.25); block(1, 0.9); }
      else if (name === 'Székesfehérvár') { tower(1.7); box(0.7, 0.9, 0.3); tower(1.7); }
      else if (name === 'Martonvásár') { tower(1.3, 0.28); box(0.6, 1, 0.45); tower(1.7, 0.3); box(0.5, 0.8, 0.4); }
      else tower(1 + 0.6 * hash(seed));
    } else if (big && r > 0.55) block(0.45 + 0.3 * r, 0.9 + r * (row ? 1.1 : 0.6));
    else box(0.5 + 0.45 * r, 0.36 + 0.26 * hash(seed + i), 0.26 + 0.16 * r);
    x += 0.12 * hash(seed + i * 5);
  }
  return { p, windows, wide: x };
}
const TOWN_ROWS = TOWNS.flatMap(({ name, km }, i) => [1, 0].map((row) => ({ km: km + 0.12 + row * 0.42, row, ...skyline(name, i * 31 + 5, row) })));

export function drawThings(g, view, mood, { km, scale, bend, odo, roll, time, ahead, stop }) {
  const { w, h, hz, cx, rw, fall } = view;
  g.clearRect(0, 0, w, h);
  const show = 1 - mood.close;
  if (show <= 0 || mood.road <= 0) return;
  g.save();
  g.translate(cx, hz);
  g.rotate(roll);
  const items = [];
  const put = (z, x, draw) => { if (z > NEAR && z < FAR) items.push({ z, x, draw }); };
  const zOf = (place) => (place - km) * scale;
  const fogged = (c, z) => mix(c, mood.low, 1 - Math.exp(-z * 0.026));
  const light = mix(mood.low, [1, 1, 1], 0.35);

  // reflector posts, tied to the asphalt so that they show the speed
  const gap = 3.4;
  for (let i = Math.ceil((odo + NEAR) / gap); i * gap < odo + Math.min(44, stop - 0.6); i++) {
    for (const x of [-1.2, 1.2]) {
      put(i * gap - odo, x, (S, z) => {
        const tall = S * 0.27;
        const wide = S * 0.034;
        g.fillStyle = css(fogged(mix([0.9, 0.89, 0.86], mood.ground, 0.25 * (1 - mood.lamp)), z));
        g.fillRect(-wide / 2, -tall, wide, tall);
        g.fillStyle = css(fogged([0.1, 0.1, 0.12], z));
        g.fillRect(-wide / 2, -tall * 0.86, wide, tall * 0.24);
        g.fillStyle = x > 0 ? '#ff7a4d' : '#fff3d6';
        g.fillRect(-wide * 0.28, -tall * 0.81, wide * 0.56, tall * 0.13);
      });
    }
  }
  // trees: only while there are any
  if (mood.green > 0.05) {
    for (let i = Math.ceil((odo + NEAR) / 0.8); i * 0.8 < odo + 46; i++) {
      const r = hash(i);
      if (hash(i + 0.37) > mood.green * (1 - 0.72 * mood.dry)) continue;
      const side = i % 2 ? 1 : -1;
      const x = side * (1.9 + 6.5 * r ** 1.4);
      const young = mood.left > 1.55; // the first plants are low
      put(i * 0.8 - odo, x, (S, z) => {
        const colour = css(fogged(mix(mood.ground, [0.03, 0.08, 0.05], 0.62), z));
        if (young || r < 0.24) fern(g, S, i, colour);
        else tree(g, S, i, mood.left > 0.29 ? hash(i + 5) > 0.25 : hash(i + 5) > 0.75, colour);
      });
    }
  }
  if (!ahead) {
    for (const a of ANIMALS) {
      const z = (KM - a.left - km) * scale;
      // nobody shows up before their time, nor stands in front of the words
      const [since, full] = { mammoth: [0.045, 0.03], person: [0.0135, 0.0115], fire: [0.0135, 0.0115] }[a.kind] ?? [1.05, 0.95];
      const seen = Math.min(1, (16 - z) / 4) * Math.min(1, Math.max(0, (since - mood.left) / (since - full))) * Math.min(1, Math.max(0, (z - 1.6) / 2.4));
      if (seen <= 0) continue;
      put(z, a.x, (S, depth) => {
        g.globalAlpha *= seen;
        const unit = S * a.size * 0.8;
        if (a.kind === 'fire') {
          const glow = g.createRadialGradient(0, -unit * 0.15, 0, 0, -unit * 0.15, unit * 1.8);
          glow.addColorStop(0, 'rgba(255,190,90,.75)');
          glow.addColorStop(0.2, 'rgba(255,130,50,.3)');
          glow.addColorStop(1, 'rgba(255,110,40,0)');
          g.fillStyle = glow;
          g.fillRect(-unit * 2, -unit * 2, unit * 4, unit * 3);
          for (let i = 0; i < 4; i++) {
            const t = 0.28 + 0.14 * Math.sin(time * (7 + i) + i * 2);
            g.fillStyle = i % 2 ? '#ffd27a' : '#ff8a3c';
            g.beginPath();
            g.moveTo((i - 2.2) * unit * 0.1, 0);
            g.quadraticCurveTo((i - 2) * unit * 0.12, -unit * t, (i - 1.5) * unit * 0.07, -unit * t * 1.7);
            g.quadraticCurveTo((i - 1) * unit * 0.12, -unit * t, (i - 0.7) * unit * 0.1, 0);
            g.fill();
          }
          return;
        }
        const [tall, path] = SHAPES[a.kind];
        const k = (S * tall * a.size) / { longneck: 2.42, hunter: 1.4, horned: 1.12, mammoth: 1.55, person: 1.72 }[a.kind];
        g.scale(k * a.face, k);
        g.fillStyle = css(fogged([0.07, 0.09, 0.09], depth));
        g.fill(path);
        g.lineWidth = 0.025;
        g.strokeStyle = css(fogged(light, depth), 0.35);
        g.stroke(path);
      });
    }
  }
  // the towns are not there yet (or not any more): they are only made of light
  const glow = mix(ahead ? RED : [0.72, 0.84, 1], [1, 0.95, 0.85], mood.stars > 0.4 ? 0 : 0.7);
  for (const t of TOWN_ROWS) {
    const z = zOf(t.km);
    put(z, -2 - t.wide - t.row * 0.5, (S) => {
      const fade = Math.min(1, (FAR - z) / 18) * Math.min(1, (z - NEAR) / 0.8) * (1 - mood.giant * 0.7) * (0.45 + 0.55 * Math.min(1, z / 6));
      g.lineJoin = 'round';
      g.beginPath();
      t.p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * S, y * S * 0.86));
      const fill = g.createLinearGradient(0, -S * 2, 0, 0);
      fill.addColorStop(0, css(mix(mood.top, glow, 0.16), 0.62 * fade));
      fill.addColorStop(1, css(mix(mood.low, glow, 0.2), 0.12 * fade));
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = css(glow, 0.2 * fade);
      g.lineWidth = Math.max(3, S * 0.06);
      g.stroke();
      g.strokeStyle = css(glow, 0.95 * fade);
      g.lineWidth = Math.max(0.8, S * 0.012);
      g.stroke();
      g.fillStyle = css([1, 0.86, 0.56], 0.85 * fade);
      const s = Math.max(1, S * 0.075);
      if (S > 9) for (const [x, y] of t.windows) g.fillRect(x * S, y * S * 0.86, s, s * 1.25);
    });
  }
  for (const { name, km: place } of TOWNS) {
    put(zOf(place), -1.62, (S) => {
      if (S < 9) return;
      const size = S * 0.17;
      g.font = `600 ${size}px ${FONT}`;
      const wide = g.measureText(name).width + size * 1.1;
      const tall = size * 1.75;
      const y = -S * 0.62;
      g.fillStyle = '#8b8d92';
      for (const x of [-0.32, 0.32]) g.fillRect(x * wide - S * 0.012, y, S * 0.024, -y);
      g.fillStyle = '#fbfbf7';
      g.beginPath();
      g.roundRect(-wide / 2, y - tall / 2, wide, tall, size * 0.22);
      g.fill();
      g.strokeStyle = '#15161a';
      g.lineWidth = Math.max(0.8, size * 0.09);
      g.beginPath();
      g.roundRect(-wide / 2 + size * 0.13, y - tall / 2 + size * 0.13, wide - size * 0.26, tall - size * 0.26, size * 0.14);
      g.stroke();
      g.fillStyle = '#15161a';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, 0, y + size * 0.05);
    });
  }
  // kilometre stones
  for (let n = Math.max(0, Math.ceil(km)); n <= END && (n - km) * scale < 46; n++) {
    put(zOf(n), 1.5, (S) => {
      const tall = S * (n === KM ? 0.72 : 0.5);
      const wide = tall * 0.6;
      const body = g.createLinearGradient(-wide / 2, 0, wide / 2, 0);
      const base = n === KM ? [1, 0.84, 0.5] : [0.97, 0.95, 0.9];
      const lit = mix(base, mix(mood.low, [1, 1, 1], 0.3), 0.35);
      body.addColorStop(0, css(mix(lit, [0, 0, 0], 0.3)));
      body.addColorStop(0.5, css(lit));
      body.addColorStop(1, css(mix(lit, [1, 1, 1], 0.35)));
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.beginPath();
      g.ellipse(-wide * 0.2, 0, wide * 0.85, wide * 0.13, 0, 0, 7);
      if (mood.space < 0.5) g.fill();
      g.fillStyle = body;
      g.beginPath();
      g.moveTo(-wide / 2, 0);
      g.lineTo(-wide / 2, -tall * 0.68);
      g.bezierCurveTo(-wide / 2, -tall * 1.1, wide / 2, -tall * 1.1, wide / 2, -tall * 0.68);
      g.lineTo(wide / 2, 0);
      g.fill();
      if (tall < 11) return;
      g.fillStyle = '#17130f';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.font = `700 ${tall * (n > 99 ? 0.25 : 0.34)}px ${FONT}`;
      g.fillText(String(n), 0, -tall * 0.42);
      g.font = `600 ${tall * 0.13}px ${FONT}`;
      g.fillText('km', 0, -tall * 0.22);
    });
  }

  items.sort((a, b) => b.z - a.z);
  for (const { z, x, draw } of items) {
    const S = rw / z;
    const X = (x + sideAt(bend, z)) * S;
    if (X < -cx - S * 9 || X > w - cx + S * 6) continue;
    g.save();
    g.translate(X, fall / z);
    // things step out of the haze, and make way before they hit the window
    g.globalAlpha = show * mood.road * Math.min(1, (FAR - z) / 8) * Math.min(1, (z - NEAR) / 0.35) * (1 - mood.flash);
    draw(S, z);
    g.restore();
  }
  g.restore();
}

// ---- the last metre, everything in its true size next to each other ----
const FOOT = shape('M.02.36C.05.1.3.08.5.14C.72.2.95.08 1.05.22C1.13.36 1.1.62.95.72C.8.8.62.72.46.7C.28.68.02.66.02.36Z');
const TOES = [[1.17, 0.2, 0.085], [1.2, 0.36, 0.062], [1.18, 0.49, 0.055], [1.13, 0.6, 0.05], [1.06, 0.69, 0.045]];
const HAND = shape('M.05.62C0 .45.1.3.28.3C.36.3.42.32.5.3L.94.2C1.02.19 1.03.27.95.29L.56.4L1.04.36C1.12.36 1.12.45 1.04.45L.57.48L1.02.53C1.1.55 1.08.63 1 .62L.56.58L.9.69C.97.72.94.79.87.77L.5.67C.42.75.4.78.42.9C.42 1 .33 1 .31.92C.27.8.12.78.05.62Z');
const MARKS = [['sapiens', 315000], ['hand', 67800], ['farming', 12000], ['writing', THIS_YEAR + 3400], ['one', THIS_YEAR], ['steam', THIS_YEAR - 1776], ['lifetime', 80]].map(([id, years]) => ({ id, mm: back(years) * 1e6 }));

export function drawMarks(g, view, mood, { names, sizes, mine }) {
  if (mood.close <= 0) return;
  const { w, h, px, edge } = view;
  const wide = w > 900;
  const y = h * (wide ? 0.66 : 0.76);
  const tall = h * (wide ? 0.11 : 0.07);
  g.save();
  g.globalAlpha = mood.close;
  g.beginPath();
  g.rect(0, 0, edge, h);
  g.clip();
  // real footprints and a real hand: 25 cm and 18 cm
  for (const [from, up, flip] of [[1290, -70, 1], [640, 70, -1]]) {
    const s = 210 * px;
    if (s < 24 || edge - from * px > w) continue;
    g.save();
    g.translate(edge - from * px, y + up * px);
    g.scale(s, s * flip);
    g.fillStyle = 'rgba(20,12,10,.55)';
    g.fill(FOOT);
    for (const [a, b, r] of TOES) {
      g.beginPath();
      g.arc(a, b, r, 0, 7);
      g.fill();
    }
    g.restore();
  }
  const hand = 180 * px;
  if (hand > 24 && hand < w * 3) {
    g.save();
    g.translate(edge - 290 * px, y - 100 * px);
    g.scale(hand, hand);
    const paint = g.createRadialGradient(0.5, 0.55, 0.2, 0.5, 0.55, 0.85);
    paint.addColorStop(0, 'rgba(176,66,30,.8)');
    paint.addColorStop(0.55, 'rgba(170,62,28,.55)');
    paint.addColorStop(1, 'rgba(160,56,26,0)');
    g.fillStyle = paint;
    g.beginPath();
    g.rect(-0.5, -0.5, 2, 2);
    g.fill();
    g.fillStyle = 'rgba(52,40,38,.86)';
    g.fill(HAND);
    g.restore();
  }
  g.textAlign = 'center';
  let last = -1e9;
  const all = mine > 0 ? [...MARKS, { id: 'you', mm: mine }].sort((a, b) => b.mm - a.mm) : MARKS;
  for (const { id, mm } of all) {
    const x = edge - mm * px;
    if (x < 30 || mm * px < 22) continue;
    g.font = `600 16px ${FONT}`;
    const half = Math.max(g.measureText(names[id]).width, 60) / 2;
    const far = Math.min(1, (x - 30) / 60) * Math.min(1, (mm * px - 22) / 40);
    if (x - half < last + 10 || far <= 0) continue;
    const X = Math.min(edge - half - 6, Math.max(half + 8, x));
    last = X + half;
    const colour = id === 'you' ? '#9fe8ff' : '#fff0d8';
    g.globalAlpha = mood.close * far;
    g.strokeStyle = colour;
    g.lineWidth = 2;
    g.shadowColor = 'rgba(10,5,5,.9)';
    g.shadowBlur = 8;
    g.beginPath();
    g.moveTo(x, y - tall);
    g.lineTo(x, y + tall);
    g.stroke();
    g.shadowBlur = 0;
    const label = (text, at) => { // on a dark plate, the strip under it is bright
      const wide = g.measureText(text).width + 18;
      g.fillStyle = 'rgba(16,11,14,.78)';
      g.beginPath();
      g.roundRect(X - wide / 2, at - 19, wide, 27, 7);
      g.fill();
      g.fillStyle = colour;
      g.fillText(text, X, at);
    };
    label(names[id], y - tall - 12);
    g.font = `500 15px ${FONT}`;
    label(sizes[id], y + tall + 24);
  }
  g.restore();
}
