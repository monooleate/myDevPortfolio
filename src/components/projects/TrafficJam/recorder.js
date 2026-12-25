// Remembers the recent past of the ring for the two pictures:
//  - rows: speed along the road, one 8-bit row per ROW_DT (the disc texture)
//  - samples: position and speed of every car, one per SAMPLE_DT (the diagram)

import { DT, RING } from './idm.js';

export const ROW_W = 512;
export const ROW_H = 512; // rows, used as a ring buffer
export const ROW_DT = 0.4;
export const SPAN = 180; // s of history shown
export const TOP_SPEED = 60 / 3.6; // speed stored as 255

const SAMPLE_DT = 0.5;

export function createRecorder() {
  const rec = { rows: new Uint8Array(ROW_W * ROW_H), count: 0, epoch: 0, samples: [], since: 0 };
  let nextRow = 0;
  let nextSample = 0;

  rec.clear = () => {
    rec.count = 0;
    rec.epoch++;
    rec.samples = [];
    nextRow = 0;
    nextSample = 0;
  };

  function writeRow({ cars }) {
    const at = (rec.count % ROW_H) * ROW_W;
    const n = cars.length;
    for (let i = 0; i < n; i++) {
      const c = cars[i];
      const next = cars[(i + 1) % n];
      const d = (next.x - c.x + RING) % RING || RING;
      const from = Math.ceil((c.x / RING) * ROW_W);
      const to = ((c.x + d) / RING) * ROW_W;
      for (let k = from; k < to; k++) {
        const f = ((k / ROW_W) * RING - c.x) / d;
        const v = c.v + (next.v - c.v) * f;
        rec.rows[at + (k % ROW_W)] = Math.min(255, Math.round((v / TOP_SPEED) * 255));
      }
    }
    rec.count++;
  }

  /** Call after every simulation step. */
  rec.push = (ring) => {
    nextRow -= DT;
    nextSample -= DT;
    rec.since = ROW_DT - nextRow; // time since the newest row, for smooth scrolling
    if (nextRow <= 1e-9) {
      writeRow(ring);
      nextRow += ROW_DT;
      rec.since = 0;
    }
    if (nextSample <= 1e-9) {
      rec.samples.push({ t: ring.t, cars: ring.cars.map((c) => [c.id, c.x, c.v]) });
      while (rec.samples.length > SPAN / SAMPLE_DT + 2) rec.samples.shift();
      nextSample += SAMPLE_DT;
    }
  };
  return rec;
}
