// The grains in the air. From afar they are a stream that only stands for the
// flow; from near every grain is one person, born or dying at the real pace.

import { GLASS } from './sand.js';

const TOP = GLASS.neck - GLASS.bulb + 6;
const PULL = 150; // cells per second²
const BORN = [1, 0.97, 0.88];
const GOLD = [1, 0.83, 0.52];
const EMBER = [0.93, 0.6, 0.32];
const OURS = [0.38, 0.84, 0.84]; // in the future: today's people
const LATER = [0.86, 0.79, 0.74]; // and those born after them

export function createFlow({ topSurface, lowSurface }) {
  const flow = { grains: [], born: 0, died: 0, debt: 0 };
  const add = (kind, y, v, spread, colour, single) => flow.grains.push({
    kind, single, x: GLASS.x + (Math.random() - 0.5) * spread, y, v, drift: (Math.random() - 0.5) * 3, size: Math.random(), colour, roll: 0, left: 0, turn: Math.random() < 0.5 ? -1 : 1,
  });

  flow.clear = () => { flow.grains = []; };

  // ours: in the future, the share of today's people among those dying; null = not there
  /** onEvent('birth' | 'death') is called for every single person seen from near. */
  flow.step = (dt, { alive, dead, near, rates, height = 62, ours = null, onEvent }) => {
    // one person at a time, at random moments but at the real average pace
    for (const [kind, rate] of [['birth', rates.births], ['death', rates.deaths]]) {
      let left = dt;
      for (let i = 0; i < 20; i++) {
        left -= -Math.log(1 - Math.random()) / rate;
        if (left < 0) break;
        if (kind === 'birth') flow.born++; else flow.died++;
        if (near) {
          if (kind === 'birth') add('top', topSurface(alive, 0) - height, 30, 16, BORN, true);
          else add('low', GLASS.neck - 1, 4, 5, GOLD, true);
          onEvent?.(kind);
        }
      }
    }
    if (!near) {
      flow.debt = Math.min(40, flow.debt + dt * 420);
      while (flow.debt >= 1) {
        flow.debt--;
        const top = Math.random() < 0.6;
        const v = (top ? 22 : 15) * (0.8 + 0.6 * Math.random());
        if (flow.grains.length < 1500) add(top ? 'top' : 'low', (top ? TOP : GLASS.neck + 1) + Math.random() * 7, v, top ? 11 : 5, ours === null ? (top ? GOLD : EMBER) : !top && Math.random() < ours ? OURS : LATER, false);
      }
    }
    flow.grains = flow.grains.filter((p) => {
      const dx = p.x - GLASS.x;
      const ground = (p.kind === 'top' ? topSurface(alive, dx) : lowSurface(dead, dx)) - 0.5;
      if (!p.roll) {
        p.v += PULL * dt;
        p.y += p.v * dt;
        p.x += p.drift * dt;
        if (p.y < ground) return true;
        // landed: some stay, the rest roll down the slope
        if (!p.single && Math.random() < 0.72) return false;
        p.roll = p.kind === 'top' ? -Math.sign(dx || 1) : p.turn;
        p.left = p.single ? 1.4 : 0.3 + Math.random() ** 2 * 2.6;
        p.v = p.kind === 'top' ? 5 : 26 + Math.random() * 38;
        return true;
      }
      p.left -= dt;
      p.v *= 1 - 0.55 * dt;
      p.x += p.roll * p.v * dt;
      p.y = ground - (p.kind === 'low' ? Math.abs(Math.sin(p.left * 17 + p.size * 9)) * 1.6 : 0);
      return p.left > 0;
    });
  };

  /** x, y, r, g, b, size for every grain in the air. */
  flow.list = () => {
    const list = [];
    for (const p of flow.grains) {
      const f = p.single && p.roll ? Math.max(0, p.left / 1.4) : 1; // a newborn's light fades into the others'
      list.push(p.x + 0.5, p.y, ...p.colour.map((c, i) => c * (0.86 + 0.14 * f) * (i === 2 ? 0.75 + 0.25 * f : 1)), p.size);
    }
    return list;
  };
  return flow;
}
