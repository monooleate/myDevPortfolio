// Life-like cellular automata on a finite board that behaves like an open plane.
//
// The visible field (cols × rows) sits inside a hidden margin. A pattern that
// reaches the outer edge of the margin is removed as a whole, so gliders fly
// away for good: they neither crash into a wall nor come back on the other side.

export const MARGIN = 40;
const REMEMBER = 130; // longest repetition that is recognised, in steps

const bits = (list) => list.reduce((m, n) => m | (1 << n), 0);
/** 'B3/S23' -> { birth, survive } as bit masks over the neighbour count. */
export function parseRule(text) {
  const [, b, s] = /^B([1-8]*)\/S([0-8]*)$/.exec(text);
  return { birth: bits([...b].map(Number)), survive: bits([...s].map(Number)) };
}
export function ruleText({ birth, survive }) {
  const digits = (mask) => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((n) => (mask >> n) & 1).join('');
  return `B${digits(birth)}/S${digits(survive)}`;
}

/** Run-length encoded pattern ('bob$2bo$3o!') -> { w, h, cells: [[x, y], …] }. */
export function parseRle(rle) {
  const cells = [];
  let x = 0;
  let y = 0;
  let w = 0;
  for (const [, n, c] of rle.matchAll(/(\d*)([bo$])/g)) {
    const run = Number(n || 1);
    if (c === '$') { y += run; x = 0; continue; }
    if (c === 'o') for (let i = 0; i < run; i++) cells.push([x + i, y]);
    x += run;
    if (c === 'o') w = Math.max(w, x);
  }
  return { w, h: y + 1, cells };
}

// A non-linear mix per cell: with a plain sum, the phases of a symmetric
// oscillator would all look the same.
function mix(i) {
  let x = Math.imul(i + 1, 0x9e3779b1);
  x ^= x >>> 15;
  x = Math.imul(x, 0x85ebca6b);
  return x ^ (x >>> 13);
}

export function createLife(cols, rows, rule = parseRule('B3/S23')) {
  const w = cols + 2 * MARGIN;
  const h = rows + 2 * MARGIN;
  let now = new Uint8Array(w * h);
  let next = new Uint8Array(w * h);
  const age = new Uint8Array(w * h); // steps a cell has been alive
  const trail = new Uint8Array(w * h); // fades after a death
  let seen = [];
  const at = (x, y) => (y + MARGIN) * w + x + MARGIN;

  const life = {
    cols, rows, rule: { ...rule }, step: 0, population: 0, period: 0,
    age, trail,
    /** Index of the first visible cell; the next row is `stride` further. */
    origin: at(0, 0),
    stride: w,
    alive: (x, y) => now[at(x, y)] === 1,
    set(x, y, on) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      const i = at(x, y);
      if (now[i] === +on) return;
      now[i] = +on;
      age[i] = +on;
      trail[i] = 0;
      life.population += on ? 1 : -1;
      life.forget();
    },
    /** Puts a pattern down with its middle at (x, y). */
    place({ w: pw, h: ph, cells }, x = Math.floor(cols / 2), y = Math.floor(rows / 2)) {
      for (const [cx, cy] of cells) life.set(x - Math.floor(pw / 2) + cx, y - Math.floor(ph / 2) + cy, true);
    },
    /** The state or the rule was changed from outside: a repetition no longer counts. */
    forget() {
      seen = [];
      life.period = 0;
    },
    advance() {
      const { birth, survive } = life.rule;
      // Locals and running column sums: this loop is the whole cost of a step.
      const old = now;
      const fresh = next;
      const ages = age;
      const trails = trail;
      let count = 0;
      let hash = 0;
      for (let y = 1; y < h - 1; y++) {
        let i = y * w + 1;
        const end = i + w - 2;
        let left = old[i - 1 - w] + old[i - 1] + old[i - 1 + w];
        let mid = old[i - w] + old[i] + old[i + w];
        for (; i < end; i++) {
          const right = old[i + 1 - w] + old[i + 1] + old[i + 1 + w];
          const sum = left + mid + right;
          left = mid;
          mid = right;
          const was = old[i];
          if (sum !== 0 && (((was ? survive : birth) >> (sum - was)) & 1)) {
            fresh[i] = 1;
            count++;
            hash = (hash + mix(i)) | 0;
            if (ages[i] < 255) ages[i]++;
            continue;
          }
          fresh[i] = 0;
          if (was) {
            ages[i] = 0;
            trails[i] = 255;
          } else if (trails[i]) {
            trails[i] = (trails[i] * 0.93) | 0;
          }
        }
      }
      [now, next] = [next, now];
      life.population = count;
      life.step++;
      if (clearEdge()) hash = null; // changed after hashing, so skip this step
      const back = hash === null ? -1 : seen.lastIndexOf(hash);
      life.period = back < 0 ? 0 : seen.length - back;
      seen.push(hash);
      if (seen.length > REMEMBER) seen.shift();
    },
    /** The same cells on a field of another size, middle on middle. */
    resized(newCols, newRows) {
      const copy = createLife(newCols, newRows, life.rule);
      const dx = Math.floor((newCols - cols) / 2);
      const dy = Math.floor((newRows - rows) / 2);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (now[at(x, y)]) copy.set(x + dx, y + dy, true);
      copy.step = life.step;
      return copy;
    },
  };

  // Removes everything connected (gaps of one cell included) to a cell that has
  // reached the edge of the margin. Never touches the visible field.
  function clearEdge() {
    const stack = [];
    const hit = (i) => { if (now[i]) stack.push(i); };
    for (let x = 1; x < w - 1; x++) { hit(w + x); hit((h - 2) * w + x); }
    for (let y = 1; y < h - 1; y++) { hit(y * w + 1); hit(y * w + w - 2); }
    if (!stack.length) return false;
    while (stack.length) {
      const i = stack.pop();
      if (!now[i]) continue;
      now[i] = 0;
      age[i] = 0;
      life.population--;
      const x = i % w;
      const y = (i / w) | 0;
      for (let ny = Math.max(1, y - 2); ny <= Math.min(h - 2, y + 2); ny++) {
        for (let nx = Math.max(1, x - 2); nx <= Math.min(w - 2, x + 2); nx++) {
          const hidden = nx < MARGIN - 4 || ny < MARGIN - 4 || nx >= w - MARGIN + 4 || ny >= h - MARGIN + 4;
          if (hidden && now[ny * w + nx]) stack.push(ny * w + nx);
        }
      }
    }
    return true;
  }
  return life;
}
