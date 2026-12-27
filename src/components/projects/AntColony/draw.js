// The field with its two scents, the ants, and the chart of trip lengths.
import { axes, curve, fit } from '../lab/canvas.js';
import { GRID, SPOT } from './ants.js';

export const LOOK = {
  light: { ground: [240, 231, 210], home: [70, 130, 190], meal: [226, 110, 20], wall: [96, 76, 56], ant: '#2a1a0e', load: '#1f7a1f', nest: '#4a341f', food: '#2f9e2f', best: '#1d1a12', grid: '#ded2b8', soft: '#5f5340', line: '#b4530a' },
  dark: { ground: [24, 20, 14], home: [40, 110, 190], meal: [255, 150, 40], wall: [120, 104, 84], ant: '#f3e6cf', load: '#a3e635', nest: '#c9a77c', food: '#8fdc3c', best: '#ffffff', grid: '#35302a', soft: '#c0b49e', line: '#ffa347' },
};
const { w: W, h: H } = GRID;

export function createField() {
  const small = document.createElement('canvas');
  small.width = W;
  small.height = H;
  const sg = small.getContext('2d');
  const image = sg.createImageData(W, H);
  return function draw(canvas, colony, { dark, way, scents }) {
    const c = dark ? LOOK.dark : LOOK.light;
    const { g, w, h } = fit(canvas);
    if (!w) return;
    const px = image.data;
    for (let i = 0; i < W * H; i++) {
      const o = i * 4;
      const wall = colony.wall[i];
      const a = scents ? Math.min(1, Math.sqrt(colony.home[i]) * 0.75) : 0;
      const b = scents ? Math.min(1, Math.sqrt(colony.meal[i]) * 0.95) : 0;
      for (let k = 0; k < 3; k++) {
        const base = c.ground[k] + (c.home[k] - c.ground[k]) * a * 0.55;
        px[o + k] = wall ? c.wall[k] : base + (c.meal[k] - base) * b * 0.85;
      }
      px[o + 3] = 255;
    }
    sg.putImageData(image, 0, 0);
    const s = w / W;
    g.imageSmoothingEnabled = true;
    g.drawImage(small, 0, 0, w, h);
    const spot = ([x, y], fill, ring) => {
      g.beginPath();
      g.arc(x * s, y * s, SPOT * s, 0, 2 * Math.PI);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = ring;
      g.stroke();
    };
    spot(colony.nest, c.nest, dark ? '#000' : '#fff');
    spot(colony.food, c.food, dark ? '#000' : '#fff');
    if (way) curve(g, way.line.map(([x, y]) => [x * s, y * s]), c.best, 2.5, [9, 7]);
    const long = Math.max(3, s * 1.1);
    for (const load of [false, true]) {
      g.beginPath();
      for (const a of colony.list) {
        if (a.full !== load) continue;
        const dx = Math.cos(a.a) * long * 0.5;
        const dy = Math.sin(a.a) * long * 0.5;
        g.moveTo(a.x * s - dx, a.y * s - dy);
        g.lineTo(a.x * s + dx, a.y * s + dy);
      }
      g.lineWidth = Math.max(1.6, s * 0.42);
      g.lineCap = 'round';
      g.strokeStyle = load ? c.load : c.ant;
      g.stroke();
    }
  };
}

export function drawTrips(canvas, list, { dark }) {
  const c = dark ? LOOK.dark : LOOK.light;
  const { g, w, h } = fit(canvas);
  if (!w) return;
  const end = Math.max(2000, list.length ? list[list.length - 1].t : 0);
  const top = Math.max(200, ...list.map((p) => Math.max(p.mean ?? 0, p.best ?? 0))) * 1.08;
  const { X, Y } = axes(g, { w, h, x: [0, end], y: [0, top], ink: c.soft, grid: c.grid, left: 46 });
  curve(g, list.filter((p) => p.best).map((p) => [X(p.t), Y(p.best)]), c.best, 2, [6, 5]);
  curve(g, list.filter((p) => p.mean).map((p) => [X(p.t), Y(p.mean)]), c.line, 2.75);
}
