// What is written and drawn over the stars: the figures of the constellations,
// their shape today, the names, the compass points and the poles.
import { BEHIND, apply, starAt } from './astro.js';
import { FONT } from '../lab/canvas';
import { constellation, starName } from './names';

const WARM = '#ffd9a0';

/** Where a direction (J2000) lands: x, y in CSS pixels and the sine of its altitude; null behind the viewer. */
export function spot({ scene, zoom, w, h }, to) {
  const c = apply(scene.view, to);
  if (c[2] < BEHIND) return null;
  const k = (2 * zoom) / (1 + c[2]);
  const m = scene.ground;
  return [w / 2 + c[0] * k, h / 2 - c[1] * k, m[6] * to[0] + m[7] * to[1] + m[8] * to[2]];
}

/** The middle of a figure (J2000). */
export function middle(stars, figure, years) {
  const sum = [0, 0, 0];
  for (const i of new Set(figure.lines.flat())) starAt(stars, i, years).to.forEach((v, k) => { sum[k] += v; });
  const d = Math.hypot(...sum);
  return sum.map((v) => v / d);
}

/** The star under the pointer, a bright one rather than a faint one; -1 if there is none. */
export function starUnder(env, x, y, { limit, solid }) {
  let best = -1;
  let least = 22;
  for (let i = 0; i < env.stars.length / 8; i++) {
    const s = starAt(env.stars, i, env.scene.years);
    if (s.mag > limit + 0.3) continue;
    const at = spot(env, s.to);
    if (!at || (solid && at[2] < 0)) continue;
    const score = Math.hypot(at[0] - x, at[1] - y) + s.mag * 1.5;
    if (score < least) {
      least = score;
      best = i;
    }
  }
  return best;
}

function segments(g, env, figures, years, solid) {
  const seen = new Map();
  const at = (i) => {
    if (!seen.has(i)) seen.set(i, spot(env, starAt(env.stars, i, years).to));
    return seen.get(i);
  };
  g.beginPath();
  for (const figure of figures) {
    for (const line of figure.lines) {
      for (let k = 1; k < line.length; k++) {
        let a = at(line[k - 1]);
        let b = at(line[k]);
        if (!a || !b || (solid && a[2] < 0 && b[2] < 0)) continue;
        if (solid && (a[2] < 0 || b[2] < 0)) { // cut at the horizon
          const t = a[2] / (a[2] - b[2]);
          const cut = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          if (a[2] < 0) a = cut;
          else b = cut;
        }
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
      }
    }
  }
  g.stroke();
}

function label(g, text, x, y, colour) {
  g.strokeStyle = '#04060ecc';
  g.lineWidth = 3;
  g.strokeText(text, x, y);
  g.fillStyle = colour;
  g.fillText(text, x, y);
}

/**
 * @param {CanvasRenderingContext2D} g
 * @param env { scene, zoom, w, h, stars, meta }
 * @param look { lines, names, ghost, solid, pick, con, today, lang, words: { n, e, s, w, north, south }, count, limit, kept }
 *   today: years from 2000 to now; count: how many of the brightest stars get their name, if not fainter than limit;
 *   kept: boxes [left, top, right, bottom] where the page has its own words, no name is written there
 */
export function drawSky(g, env, look) {
  const { meta, stars, scene, w, h } = env;
  const { solid } = look;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const chosen = meta.figures.filter((f) => f.id === look.con);
  const taken = (x, y, wide) => look.kept.some(([l, t, r, b]) => x + wide > l && x < r && y > t && y < b);

  if (look.ghost && Math.abs(scene.years - look.today) > 300) {
    g.setLineDash([3, 5]);
    g.lineWidth = 1.2;
    g.strokeStyle = '#ffffff66';
    segments(g, env, look.con ? chosen : meta.figures, look.today, solid);
    g.setLineDash([]);
  }
  if (look.lines) {
    g.lineWidth = 1.1;
    g.strokeStyle = '#8fa8ff58';
    segments(g, env, meta.figures.filter((f) => f.id !== look.con), scene.years, solid);
  }
  if (chosen.length) {
    g.lineWidth = 2;
    g.strokeStyle = WARM;
    segments(g, env, chosen, scene.years, solid);
  }

  // the compass points stand on the horizon
  g.font = `700 15px ${FONT}`;
  [[look.words.n, 0, 1], [look.words.e, 1, 0], [look.words.s, 0, -1], [look.words.w, -1, 0]].forEach(([text, east, north]) => {
    const c = apply(scene.cam, [east, north, 0]);
    if (c[2] < BEHIND) return;
    const k = (2 * env.zoom) / (1 + c[2]);
    const [x, y] = [w / 2 + c[0] * k, h / 2 - c[1] * k];
    g.fillStyle = WARM;
    g.fillRect(x - 1, y - 7, 2, 7);
    label(g, text, x, y - 19, WARM);
  });

  // the poles of the sky: everything turns around them
  g.font = `500 12px ${FONT}`;
  [[scene.pole, look.words.north], [scene.pole.map((v) => -v), look.words.south]].forEach(([to, text]) => {
    const at = spot(env, to);
    if (!at || (solid && at[2] < 0)) return;
    g.strokeStyle = '#9fe3ff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(at[0] - 7, at[1]);
    g.lineTo(at[0] + 7, at[1]);
    g.moveTo(at[0], at[1] - 7);
    g.lineTo(at[0], at[1] + 7);
    g.stroke();
    label(g, text, at[0], at[1] + 17, '#9fe3ff');
  });

  if (look.names) {
    g.font = `600 11px ${FONT}`;
    if ('letterSpacing' in g) g.letterSpacing = '1.2px';
    for (const figure of meta.figures) {
      const at = spot(env, middle(stars, figure, scene.years));
      if (!at || (solid && at[2] < 0.03) || at[0] < 30 || at[0] > w - 30 || at[1] < 20 || at[1] > h - 12 || taken(at[0] - 50, at[1], 100)) continue;
      label(g, constellation(figure.id, look.lang).toUpperCase(), at[0], at[1], figure.id === look.con ? WARM : '#a9bbffd9');
    }
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }

  g.font = `500 13px ${FONT}`;
  g.textAlign = 'left';
  const names = new Map(meta.names);
  const written = [];
  for (const [i, name] of meta.names) {
    if (i >= look.count && i !== look.pick) continue;
    const s = starAt(stars, i, scene.years);
    const at = spot(env, s.to);
    if (!at || (solid && at[2] < 0.01) || at[0] < 0 || at[0] > w || at[1] < 0 || at[1] > h) continue;
    if (i !== look.pick && (s.mag > look.limit || taken(at[0], at[1] - 9, 90) || written.some(([x, y]) => Math.abs(x - at[0]) < 70 && Math.abs(y - at[1]) < 15))) continue;
    written.push(at);
    label(g, starName(name, look.lang), at[0] + 9, at[1] - 9, i === look.pick ? WARM : '#ffffffe0');
  }

  if (look.pick >= 0) {
    const at = spot(env, starAt(stars, look.pick, scene.years).to);
    if (at) {
      g.strokeStyle = WARM;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(at[0], at[1], 13, 0, 2 * Math.PI);
      g.stroke();
      if (!names.has(look.pick) && look.pickName) label(g, look.pickName, at[0] + 16, at[1] - 12, WARM);
    }
  }
}
