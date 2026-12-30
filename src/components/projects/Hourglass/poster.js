// The hourglass of the day as a poster. A4 and A3 have the same shape, so one
// picture serves both: 400 dots per inch on A4, 283 on A3. White paper, little ink.
import { GLASS, findTop } from './sand.js';
import { createFlow } from './flow.js';
import { createGlass } from './renderer.js';
import { ERAS, GRAIN, PER_SECOND, inYear, younger, yearOf } from './people.js';
import { picturePdf } from './pdf.js';

export const PAPERS = { a4: [210, 297], a3: [297, 420] };
const W = 3308;
const H = 4678;
const EDGE = 230; // printers leave about 4 mm of the paper white
const UNIT = 3.72; // pixels per grain
const NECK = 2130; // where on the page the neck of the glass is
const INK = '#2a1a14';
const SOFT = '#66503f';
const HOT = '#9a4a12';
const BLUE = '#0b5c96';
const FONT = "Inter, system-ui, 'Segoe UI', sans-serif";

/** words(id, values): a text of the page; number(n): in billions, with one decimal. */
export async function drawPoster({ sand, words, number, lang, born, size = 1 }) {
  const day = new Date();
  const now = inYear(yearOf(day));
  const alive = Math.round(now.alive / GRAIN);
  const dead = Math.round(now.dead / GRAIN);
  await Promise.all([400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 60px Inter`, 'aőűÁ'))).catch(() => {});

  const page = document.createElement('canvas');
  page.width = Math.round(W * size);
  page.height = Math.round(H * size);
  const g = page.getContext('2d', { alpha: false });
  if (!g) throw new Error('no canvas');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, page.width, page.height);

  // the glass
  const top = NECK - 470 * UNIT;
  const tall = 960 * UNIT;
  const canvas = document.createElement('canvas');
  const gl = createGlass(canvas, sand.order);
  try {
    const flow = createFlow(sand);
    for (let i = 0; i < 240; i++) flow.step(1 / 60, { alive, dead, near: false, rates: PER_SECOND });
    const [w, h] = [page.width, Math.round(tall * size)];
    gl.show({ size: [w, h], grain: 1.15 * size, x: w / 2, y: (NECK - top) * size, cx: GLASS.x, cy: GLASS.neck, zoom: UNIT * size }, {
      alive, dead, eras: ERAS.map((e) => e.dead / GRAIN), mine: null, bg: [1, 1, 1], dark: false, time: 0.6,
      future: { ahead: 0, still: alive, turn: dead, last: dead + 1, mixed: new Array(16).fill(0) },
    }, flow.list());
    const context = canvas.getContext('webgl2');
    if (context.drawingBufferWidth !== w || context.drawingBufferHeight !== h || context.getError()) throw new Error('too big');
    g.drawImage(canvas, 0, Math.round(top * size));
    context.getExtension('WEBGL_lose_context')?.loseContext();
  } finally {
    gl.dispose();
  }
  g.scale(size, size);
  for (const x of [0, W]) { // the light ends before the edge of the paper, where printers cannot go
    const fade = g.createLinearGradient(x, 0, Math.abs(x - 420), 0);
    fade.addColorStop(0.2, '#fff');
    fade.addColorStop(1, '#fff0');
    g.fillStyle = fade;
    g.fillRect(x ? W - 420 : 0, top, 420, tall);
  }

  const write = (text, x, y, px, { weight = 500, colour = INK, align = 'left', most = Infinity } = {}) => {
    g.font = `${weight} ${px}px ${FONT}`;
    const wide = g.measureText(text).width;
    if (wide > most) g.font = `${weight} ${(px * most) / wide}px ${FONT}`;
    g.fillStyle = colour;
    g.textAlign = align;
    g.fillText(text, x, y);
  };
  const lines = (text, x, y, px, most, colour = SOFT) => {
    g.font = `400 ${px}px ${FONT}`;
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (g.measureText(longer).width > most && line) {
        write(line, x, y, px, { weight: 400, colour });
        y += px * 1.38;
        line = word;
      } else line = longer;
    }
    write(line, x, y, px, { weight: 400, colour });
  };

  write(words('hgTitle'), W / 2, 330, 208, { weight: 700, align: 'center', most: W - 2 * EDGE });
  write(`${new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(day)} · ${words('hgPosterGrain')}`, W / 2, 445, 68, { colour: SOFT, align: 'center' });

  // the two big numbers stand at the waist
  const amount = (n, label, x, align) => {
    write(number(n), x, NECK + 10, 290, { weight: 700, align, colour: HOT });
    write(words('hgPosterBillion'), x, NECK + 152, 92, { weight: 600, align });
    write(words(label), x, NECK + 246, 66, { colour: SOFT, align });
  };
  amount(now.alive, 'hgAlive', EDGE, 'left');
  amount(now.dead, 'hgDead', W - EDGE, 'right');

  // the names of the layers, on the layers
  ERAS.concat({ dead: now.dead }).forEach(({ dead: end }, i) => {
    const from = i ? ERAS[i - 1].dead : 0;
    const mid = i === ERAS.length ? from + (end - from) * 0.42 : (from + end) / 2;
    const y = NECK + (sand.lowSurface(mid / GRAIN, 0) - GLASS.neck) * UNIT + 20;
    g.save();
    g.shadowColor = '#2a1208';
    g.shadowBlur = 22 * size;
    for (let k = 0; k < 3; k++) write(`${words(`hgEra${i + 1}`)}  ·  ${words('hgPosterPeople', { n: number(end - from) })}`, W / 2, y, 58, { weight: 600, colour: '#fff', align: 'center' });
    g.restore();
  });

  // the reader's own grain, if we know the year of birth
  if (born) {
    const age = Math.max(0, yearOf(day) - born - 0.5);
    const place = findTop(sand.order, Math.max(80, alive * (1 - younger(age))), 22);
    if (place) {
      const x = W / 2 + (place[0] - GLASS.x + 0.5) * UNIT;
      const y = NECK + (place[1] - GLASS.neck + 0.5) * UNIT;
      const [tx, ty] = [W - EDGE, NECK - 490];
      const text = words('hgPosterYouText', { n: number(inYear(Math.min(born + 0.5, now.year)).born) });
      g.font = `500 48px ${FONT}`;
      const bend = tx - g.measureText(text).width - 30;
      g.strokeStyle = '#fff';
      g.lineWidth = 18;
      g.beginPath();
      g.arc(x, y, 34, 0, 7);
      g.stroke();
      g.strokeStyle = BLUE;
      g.lineWidth = 8;
      g.beginPath();
      g.arc(x, y, 34, 0, 7);
      const far = Math.hypot(bend - x, ty + 40 - y);
      g.moveTo(x + (34 * (bend - x)) / far, y + (34 * (ty + 40 - y)) / far);
      g.lineTo(bend, ty + 40);
      g.lineTo(tx, ty + 40);
      g.stroke();
      g.fillStyle = BLUE;
      g.beginPath();
      g.arc(x, y, 11, 0, 7);
      g.fill();
      write(words('hgPosterYou'), tx, ty + 8, 78, { weight: 700, colour: BLUE, align: 'right' });
      write(text, tx, ty + 108, 48, { colour: SOFT, align: 'right' });
    }
  }

  const third = (W - 2 * EDGE - 2 * 110) / 3;
  [1, 2, 3].forEach((n, i) => {
    const x = EDGE + i * (third + 110);
    lines(words(`hgPosterFact${n}`), x, 4070, 56, third, INK);
  });
  g.fillStyle = '#d8c8b8';
  g.fillRect(EDGE, 4330, W - 2 * EDGE, 3);
  lines(words('hgPosterSource'), EDGE, 4400, 40, W - 2 * EDGE - 620);
  write('jmeszaros.dev', W - EDGE, 4400, 52, { weight: 600, align: 'right' });
  return page;
}

/** Makes the poster and hands it over as a download. */
export async function savePoster({ paper, name, title, ...what }) {
  let page;
  try {
    page = await drawPoster(what);
  } catch { // a phone may not have room for the big picture
    page = await drawPoster({ ...what, size: 0.6 });
  }
  const blob = await new Promise((done) => page.toBlob(done, 'image/jpeg', 0.95));
  if (!blob) throw new Error('no picture');
  const bytes = picturePdf({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: page.width, h: page.height, page: PAPERS[paper], title });
  page.width = 0;
  const href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = href;
  const day = new Date();
  link.download = `${name}-${paper}-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 60000);
}
