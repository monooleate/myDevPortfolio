// Drawing: the field and the population chart, both on plain 2D canvases.

// Colour of a living cell by age in steps, and of the trail a dead one leaves.
const NIGHT = {
  bg: [5, 19, 24], trail: [20, 74, 82], line: '#7be49588', fill: '#7be49526', glow: true,
  ages: [[1, [248, 255, 214]], [4, [160, 240, 146]], [16, [48, 200, 158]], [60, [30, 142, 176]], [255, [40, 98, 156]]],
};
const DAY = {
  bg: [243, 248, 246], trail: [170, 224, 203], line: '#0a7f56', fill: '#0a7f5622', glow: false,
  ages: [[1, [34, 190, 116]], [4, [8, 156, 108]], [16, [6, 116, 118]], [60, [14, 78, 112]], [255, [18, 42, 82]]],
};

const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const pack = ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; // little endian RGBA

function palette(look) {
  const live = new Uint32Array(256);
  for (let a = 0; a < 256; a++) {
    let i = 1;
    while (i < look.ages.length - 1 && a > look.ages[i][0]) i++;
    const [a0, c0] = look.ages[i - 1];
    const [a1, c1] = look.ages[i];
    live[a] = pack(lerp(c0, c1, Math.min(1, Math.max(0, (a - a0) / (a1 - a0)))));
  }
  const dead = Uint32Array.from({ length: 256 }, (_, i) => (i ? pack(lerp(look.bg, look.trail, i / 255)) : 0)); // 0: see-through
  return { ...look, live, dead };
}
const LOOKS = { dark: palette(NIGHT), light: palette(DAY) };

/** Canvas size, cell size in device pixels, and how many cells fit. */
export function measure(canvas, cell) {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * d);
  const h = Math.round(canvas.clientHeight * d);
  const px = Math.max(1, Math.round(cell * d));
  const cols = Math.ceil(w / px);
  const rows = Math.ceil(h / px);
  return { d, w, h, px, cols, rows, left: Math.floor((w - cols * px) / 2), top: Math.floor((h - rows * px) / 2) };
}

/** The cell under a point given in CSS pixels from the canvas corner. */
export const cellAt = (m, x, y) => [Math.floor((x * m.d - m.left) / m.px), Math.floor((y * m.d - m.top) / m.px)];

export function createPainter() {
  const small = document.createElement('canvas'); // one pixel per cell
  const sg = small.getContext('2d');
  let image = null;
  return function paint(canvas, life, m, dark) {
    const look = dark ? LOOKS.dark : LOOKS.light;
    if (canvas.width !== m.w || canvas.height !== m.h) {
      canvas.width = m.w;
      canvas.height = m.h;
    }
    if (!image || image.width !== life.cols || image.height !== life.rows) {
      small.width = life.cols;
      small.height = life.rows;
      image = sg.createImageData(life.cols, life.rows);
    }
    const out = new Uint32Array(image.data.buffer);
    const { age, trail, origin, stride, cols, rows } = life;
    for (let y = 0, o = 0; y < rows; y++) {
      for (let i = origin + y * stride, end = i + cols; i < end; i++, o++) {
        out[o] = age[i] ? look.live[age[i]] : look.dead[trail[i]];
      }
    }
    sg.putImageData(image, 0, 0);

    const g = canvas.getContext('2d');
    const W = cols * m.px;
    const H = rows * m.px;
    g.fillStyle = `rgb(${look.bg})`;
    g.fillRect(0, 0, m.w, m.h);
    g.imageSmoothingEnabled = false;
    g.drawImage(small, m.left, m.top, W, H);
    if (m.px >= 5 * m.d) { // gaps between the cells
      const gap = Math.max(1, Math.round(m.px / 9));
      for (let x = 0; x <= cols; x++) g.fillRect(m.left + x * m.px, 0, gap, m.h);
      for (let y = 0; y <= rows; y++) g.fillRect(0, m.top + y * m.px, m.w, gap);
    }
    if (look.glow) { // the same picture again, blurred by the scaling itself
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.3;
      g.imageSmoothingEnabled = true;
      g.drawImage(small, m.left, m.top, W, H);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
  };
}

/** Population over the whole run; thins itself out so it never grows long. */
export function createHistory(limit = 900) {
  let every = 1;
  let list = [];
  return {
    get list() { return list; },
    get last() { return Math.max(1, (list.length - 1) * every); },
    clear() { list = []; every = 1; },
    push(step, population) {
      if (step % every) return;
      list.push(population);
      if (list.length > limit) {
        list = list.filter((_, i) => i % 2 === 0);
        every *= 2;
      }
    },
  };
}

export function drawChart(canvas, history, dark) {
  const look = dark ? LOOKS.dark : LOOKS.light;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * d);
  const h = Math.round(canvas.clientHeight * d);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, w, h);
  const { list } = history;
  if (list.length < 2) return;
  const top = Math.max(10, ...list);
  const X = (i) => (i / (list.length - 1)) * w;
  const Y = (v) => h - 2 * d - (v / top) * (h - 6 * d);
  g.beginPath();
  list.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](X(i), Y(v)));
  g.lineWidth = 1.75 * d;
  g.lineJoin = 'round';
  g.strokeStyle = look.line;
  g.stroke();
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.fillStyle = look.fill;
  g.fill();
}

/** The cells of a word set in the site's font, about `cols` × `rows` at most. */
export function wordCells(word, cols, rows) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d', { willReadFrequently: true });
  const font = (size) => `800 ${size}px Inter, system-ui, sans-serif`;
  g.font = font(100);
  const size = Math.floor(Math.min((cols / g.measureText(word).width) * 100, rows / 0.98));
  g.font = font(size);
  const w = (c.width = Math.ceil(g.measureText(word).width) + 2);
  const h = (c.height = Math.ceil(size * 1.3));
  g.font = font(size);
  g.fillText(word, 1, size * 1.05);
  const { data } = g.getImageData(0, 0, w, h);
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 127) cells.push([x, y]);
  const ys = cells.map((p) => p[1]);
  const y0 = Math.min(...ys);
  return { w, h: Math.max(...ys) - y0 + 1, cells: cells.map(([x, y]) => [x, y - y0]) };
}
