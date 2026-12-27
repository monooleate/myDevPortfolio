// A serial production line as an event simulation: five machines, a queue in
// front of each, and one rule for letting new material in.
//
// limit = n: always exactly n pieces inside; one may enter when one leaves.
// limit = Infinity: the first machine never waits, whatever happens after it.

import { createRandom } from '../lab/random.js';

export const STORE = 400; // the unlimited line stops here: the store room is full
const TICK = 60; // seconds between two entries of the measurement log

export function createLine({ cycles, cv = 0.5, limit = 12, seed = 1 }) {
  const random = createRandom(seed);
  const stations = cycles.map((cycle) => ({ cycle, queue: [], job: null, left: 0, stopped: 0, busy: 0 }));
  let nextId = 1;
  const line = { t: 0, stations, cv, limit, out: 0, inside: 0, area: 0, exits: [], log: [] };

  const admit = () => {
    const first = stations[0];
    if (Number.isFinite(line.limit)) {
      while (line.inside < line.limit) {
        first.queue.push({ id: nextId++, from: line.t });
        line.inside++;
      }
    } else if (!first.job && !first.queue.length && line.inside < STORE) {
      first.queue.push({ id: nextId++, from: line.t });
      line.inside++;
    }
  };
  const load = () => {
    admit();
    for (const s of stations) {
      if (s.job || !s.queue.length) continue;
      s.job = s.queue.shift();
      s.left = random.gamma(s.cycle, line.cv);
    }
  };
  const mark = () => {
    line.log.push({ t: line.t, out: line.out, area: line.area, busy: stations.map((s) => s.busy) });
    if (line.log.length > 260) line.log.shift();
  };

  line.advance = (seconds) => {
    let rest = seconds;
    while (rest > 1e-9) {
      load();
      let dt = Math.min(rest, TICK - (line.t % TICK) || TICK);
      for (const s of stations) {
        if (s.stopped > 0) dt = Math.min(dt, s.stopped);
        else if (s.job) dt = Math.min(dt, s.left);
      }
      line.t += dt;
      line.area += line.inside * dt;
      rest -= dt;
      stations.forEach((s, i) => {
        if (s.stopped > 0) {
          s.stopped = Math.max(0, s.stopped - dt);
          return;
        }
        if (!s.job) return;
        s.busy += dt;
        s.left -= dt;
        if (s.left > 1e-9) return;
        const { job } = s;
        s.job = null;
        if (i + 1 < stations.length) stations[i + 1].queue.push(job);
        else {
          line.out++;
          line.inside--;
          line.exits.push({ t: line.t, lead: line.t - job.from });
          if (line.exits.length > 4000) line.exits.splice(0, 1000);
        }
      });
      if (line.t % TICK < 1e-6 || TICK - (line.t % TICK) < 1e-6) {
        line.t = Math.round(line.t);
        mark();
      }
    }
    load();
  };
  /** Forget the measurements, keep the pieces: used after a setting changes. */
  line.remeasure = () => {
    line.exits = [];
    line.log = [];
    mark();
  };
  /** Averages over the last `span` seconds; null until enough pieces have left. */
  line.measure = (span = 7200) => {
    const from = line.log.find((m) => m.t >= line.t - span) ?? line.log[0];
    const dt = line.t - from.t;
    const exits = line.exits.filter((e) => e.t > from.t);
    if (dt < 600 || exits.length < 5) return null;
    return {
      dt,
      rate: ((line.out - from.out) / dt) * 3600, // pieces per hour
      inside: (line.area - from.area) / dt,
      lead: exits.reduce((a, e) => a + e.lead, 0) / exits.length, // seconds
      busy: stations.map((s, i) => (s.busy - from.busy[i]) / dt),
    };
  };
  mark();
  load();
  return line;
}

/** Best possible output (pieces/hour) with n pieces inside and no variation at all. */
export const bestRate = (cycles, n) => 3600 * Math.min(n / cycles.reduce((a, b) => a + b, 0), 1 / Math.max(...cycles));

/** Exact output with exponential machining times (mean value analysis), for n = 1..max. */
export function randomRates(cycles, max) {
  let waiting = cycles.map(() => 0);
  return Array.from({ length: max }, (_, k) => {
    const times = cycles.map((s, i) => s * (1 + waiting[i]));
    const rate = (k + 1) / times.reduce((a, b) => a + b, 0);
    waiting = times.map((r) => rate * r);
    return rate * 3600;
  });
}
