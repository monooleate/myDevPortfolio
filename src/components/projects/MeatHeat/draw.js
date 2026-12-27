// The cut through the meat and the temperature chart.
import { axes, curve, dot, fit } from '../lab/canvas.js';

export const LOOK = {
  light: { core: '#c2410c', surface: '#7c5a10', other: '#8a7a74', grid: '#ecdcd2', soft: '#6b4c42', stall: '#fb923c33', panel: '#ffffff', ink: '#2a1410' },
  dark: { core: '#ff8a50', surface: '#e8c15a', other: '#96827a', grid: '#3a231c', soft: '#cdb0a5', stall: '#ff8a5026', panel: '#22130e', ink: '#fdf1ea' },
};
// What the meat looks like at a temperature: raw, medium, well done, falling apart.
const MEAT = [[5, [150, 24, 44]], [45, [178, 38, 52]], [54, [206, 74, 80]], [60, [214, 118, 110]], [66, [196, 146, 124]], [74, [168, 128, 100]], [92, [128, 86, 58]], [130, [58, 34, 24]]];
// The same as a heat camera would see it.
const HEAT = [[5, [28, 18, 84]], [30, [96, 26, 140]], [50, [188, 40, 118]], [65, [236, 88, 62]], [80, [250, 160, 46]], [95, [253, 224, 110]], [130, [255, 252, 226]]];
export function colourAt(T, camera) {
  const list = camera ? HEAT : MEAT;
  let i = 1;
  while (i < list.length - 1 && T > list[i][0]) i++;
  const [a, ca] = list[i - 1];
  const [b, cb] = list[i];
  const f = Math.min(1, Math.max(0, (T - a) / (b - a)));
  return ca.map((v, k) => v + (cb[k] - v) * f);
}
export const scaleCss = (camera) => `linear-gradient(90deg, ${[5, 20, 35, 45, 55, 60, 65, 75, 85, 95].map((T) => `rgb(${colourAt(T, camera).map(Math.round)}) ${((T - 5) / 90) * 100}%`).join(', ')})`;

const SIZE = 260; // the cut is painted at this size and scaled up
const FIBRE = Array.from({ length: SIZE * SIZE }, (_, i) => {
  // fixed grain so the meat does not flicker
  const x = i % SIZE;
  const y = Math.floor(i / SIZE);
  const n = Math.sin(x * 0.9 + y * 0.35 + Math.sin(y * 0.05) * 9) * 0.5 + Math.sin(x * 12.9898 + y * 78.233) * 0.5;
  const vein = Math.abs(Math.sin(x * 0.045 + Math.sin(y * 0.03) * 3.2) + Math.sin(y * 0.052 + 1.3));
  return n * 5 + (vein < 0.09 ? 34 : 0);
});
/** The outline is not quite round: 0 in the middle, 1 on the surface. */
const depth = (x, y) => {
  const a = Math.atan2(y, x);
  return Math.hypot(x, y) / (0.86 + 0.035 * Math.sin(2 * a + 0.6) + 0.025 * Math.sin(3 * a) + 0.012 * Math.sin(7 * a + 1));
};

export function createCut() {
  const small = document.createElement('canvas');
  small.width = SIZE;
  small.height = SIZE;
  const sg = small.getContext('2d');
  const image = sg.createImageData(SIZE, SIZE);
  return function draw(canvas, frame, { camera, wrapped, scale }) {
    const { g, w, h } = fit(canvas);
    if (!w) return;
    const { T } = frame;
    const n = T.length;
    const bark = Math.min(1, frame.lost * 5);
    const px = image.data;
    for (let y = 0, i = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++, i++) {
        const r = depth((x / SIZE) * 2 - 1, (y / SIZE) * 2 - 1);
        const o = i * 4;
        if (r > 1) {
          px[o + 3] = 0;
          continue;
        }
        const s = r * n - 0.5;
        const k = Math.floor(s);
        const t = k < 0 ? T[0] : k >= n - 1 ? T[n - 1] + (frame.surface - T[n - 1]) * Math.min(1, (s - n + 1) * 2) : T[k] + (T[k + 1] - T[k]) * (s - k);
        const c = colourAt(t, camera);
        const grain = camera ? 0 : FIBRE[i];
        const crust = camera ? 0 : Math.max(0, (r - 0.95) / 0.05) * bark * 0.8;
        px[o] = (c[0] + grain) * (1 - crust) + 40 * crust;
        px[o + 1] = (c[1] + grain) * (1 - crust) + 20 * crust;
        px[o + 2] = (c[2] + grain) * (1 - crust) + 14 * crust;
        px[o + 3] = Math.min(255, (1 - r) * 60 * 255);
      }
    }
    sg.putImageData(image, 0, 0);
    const size = Math.min(w, h) * scale;
    const [x0, y0] = [(w - size) / 2, (h - size) / 2];
    g.imageSmoothingQuality = 'high';
    g.drawImage(small, x0, y0, size, size);
    if (wrapped) {
      g.beginPath();
      for (let k = 0; k <= 120; k++) {
        const a = (k / 120) * 2 * Math.PI;
        const r = (size / 2) * ((0.86 + 0.035 * Math.sin(2 * a + 0.6) + 0.025 * Math.sin(3 * a)) + 0.045 + 0.018 * Math.sin(k * 2.7));
        g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
      }
      g.closePath();
      g.lineWidth = 6;
      g.strokeStyle = '#aeb6bf';
      g.stroke();
      g.lineWidth = 2;
      g.strokeStyle = '#eef2f6';
      g.stroke();
    }
    // the probe: tip in the middle
    g.lineCap = 'round';
    g.strokeStyle = '#8b939c';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.lineTo(w / 2 + size * 0.38, h / 2 - size * 0.5);
    g.stroke();
    dot(g, w / 2, h / 2, 5, '#ffffff', '#30363d');
  };
}

export function drawChart(canvas, { run, other, hour, air, target, dark }) {
  const c = dark ? LOOK.dark : LOOK.light;
  const { g, w, h } = fit(canvas);
  if (!w) return null;
  const end = Math.max(run.hours, other?.hours ?? 0);
  const { X, Y } = axes(g, { w, h, x: [0, end], y: [0, Math.max(target + 10, Math.min(air, target + 25))], ink: c.soft, grid: c.grid, fy: (v) => `${v}°`, left: 38 });
  if (run.stall) {
    g.fillStyle = c.stall;
    g.fillRect(X(run.stall.from), 12, X(run.stall.to) - X(run.stall.from), h - 38);
  }
  g.save();
  g.beginPath();
  g.rect(38, 4, w - 38, h - 30);
  g.clip();
  curve(g, [[X(0), Y(target)], [X(end), Y(target)]], c.soft, 1, [2, 4]);
  if (other) curve(g, other.frames.map((f) => [X(f.t), Y(f.core)]), c.other, 2, [6, 5]);
  curve(g, run.frames.map((f) => [X(f.t), Y(f.surface)]), c.surface, 1.75);
  curve(g, run.frames.map((f) => [X(f.t), Y(f.core)]), c.core, 3);
  if (run.wrapped !== null) curve(g, [[X(run.wrapped), 8], [X(run.wrapped), h - 26]], '#8f99a3', 3);
  g.restore();
  const now = run.frames.findLast((f) => f.t <= hour) ?? run.frames[0];
  curve(g, [[X(hour), 8], [X(hour), h - 26]], c.ink, 1);
  dot(g, X(hour), Y(now.core), 6, c.core, c.panel);
  return end;
}
