// Traffic on a ring road with the Intelligent Driver Model (IDM):
// Treiber, Hennecke & Helbing, Phys. Rev. E 62, 1805 (2000).
// Pure functions + a small mutable simulation, no DOM. SI units everywhere.

export const RING = 230; // m, circumference
export const CAR = 4.5; // m, vehicle length
export const S0 = 2; // m, bumper-to-bumper distance at standstill
export const B = 1.5; // m/s², comfortable braking
export const DT = 0.05; // s, integration step
const MAX_BRAKE = 8; // m/s², physical limit

/**
 * IDM acceleration. s: gap to the car ahead, v: own speed, vl: its speed.
 * p: { v0 desired speed, T time headway, a maximum acceleration }
 */
export function idm(s, v, vl, { v0, T, a }) {
  const want = S0 + Math.max(0, v * T + (v * (v - vl)) / (2 * Math.sqrt(a * B)));
  return a * (1 - (v / v0) ** 4 - (want / Math.max(s, 0.1)) ** 2);
}

/** Even spacing: the bumper-to-bumper gap for n cars. */
export const evenGap = (n) => RING / n - CAR;

/** Speed at which n evenly spaced cars neither accelerate nor brake. */
export function evenSpeed(n, p) {
  const s = evenGap(n);
  if (s <= S0) return 0;
  let lo = 0;
  let hi = p.v0;
  for (let i = 0; i < 50; i++) {
    const v = (lo + hi) / 2;
    if (idm(s, v, v, p) > 0) lo = v;
    else hi = v;
  }
  return lo;
}

/**
 * Linear stability of the even flow. A small ripple with m waves around the
 * ring grows like exp(λt), where λ² = fs(q − 1) + λ(fv + fl·q), q = e^(−2πim/n).
 * Returns the largest real part of λ over all ripples, in 1/s. Positive: the
 * even flow is unstable and a jam builds up by itself.
 */
export function growthRate(n, p) {
  const s = evenGap(n);
  const v = evenSpeed(n, p);
  if (v <= 0) return 0;
  const root = Math.sqrt(p.a * B);
  const want = S0 + v * p.T;
  const fs = (2 * p.a * want ** 2) / s ** 3;
  const fl = (p.a * want * v) / (s * s * root); // ∂/∂(speed of the car ahead)
  const fv = (-4 * p.a * v ** 3) / p.v0 ** 4 - (2 * p.a * want * p.T) / (s * s) - fl;
  let best = -Infinity;
  for (let m = 1; m <= n / 2; m++) {
    const k = (2 * Math.PI * m) / n;
    const c = Math.cos(k);
    const d = -Math.sin(k);
    // λ² − Bλ − C = 0 with complex B, C
    const br = fv + fl * c;
    const bi = fl * d;
    const re = br * br - bi * bi + 4 * fs * (c - 1);
    const im = 2 * br * bi + 4 * fs * d;
    const rootRe = Math.sqrt((Math.hypot(re, im) + re) / 2);
    best = Math.max(best, (br + rootRe) / 2);
  }
  return best;
}

// Small deterministic generator, so that a run can be repeated in the tests.
function random(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cars are stored in driving order: the car ahead of i is i + 1 (cyclic). */
export function createRing(n, params, { noise = 0.05, seed = 1 } = {}) {
  const rnd = random(seed);
  const v = evenSpeed(n, params);
  let nextId = 0;
  const car = (x, speed) => ({ id: nextId++, x, v: speed, acc: 0, brake: 0, avg: speed });
  const ring = {
    t: 0,
    params: { ...params },
    smart: false,
    cars: Array.from({ length: n }, (_, i) => car((i * RING) / n, v)),
  };

  const gap = (i) => {
    const { cars } = ring;
    if (cars.length === 1) return RING - CAR;
    const d = cars[(i + 1) % cars.length].x - cars[i].x;
    return (d < 0 ? d + RING : d) - CAR;
  };
  ring.gap = gap;

  /** Adds or removes cars one by one: in the widest gap, or the last one added. */
  ring.setCount = (count) => {
    const { cars } = ring;
    while (cars.length > count) {
      const newest = cars.reduce((b, c, i) => (c.id > cars[b].id ? i : b), 0);
      cars.splice(newest, 1);
    }
    while (cars.length < count) {
      let w = 0;
      for (let i = 1; i < cars.length; i++) if (gap(i) > gap(w)) w = i;
      const ahead = cars[(w + 1) % cars.length];
      const x = (cars[w].x + (gap(w) + CAR) / 2) % RING;
      cars.splice(w + 1, 0, car(x, Math.min(cars[w].v, ahead.v)));
    }
  };

  /** One driver touches the brake pedal for a moment. */
  ring.tapBrake = (id, seconds = 1.5) => {
    const c = ring.cars.find((k) => k.id === id);
    if (c) c.brake = seconds;
  };

  ring.step = () => {
    const { cars, params: p } = ring;
    const size = cars.length;
    const smartId = ring.smart ? ring.smartId() : -1;
    for (let i = 0; i < size; i++) {
      const c = cars[i];
      const s = gap(i);
      const vl = cars[(i + 1) % size].v;
      let acc = idm(s, c.v, vl, p);
      // The smart car remembers its own average speed and refuses to go much
      // faster, so it leaves a gap in which the wave ahead can dissolve.
      c.avg += ((c.v - c.avg) * DT) / 40;
      if (c.id === smartId) acc = Math.min(acc, c.avg * 1.05 + 0.1 - c.v); // reached in ~1 s
      // human unsteadiness, only while moving (a standing car does not creep)
      acc += noise * Math.sqrt(12 / DT) * (rnd() - 0.5) * Math.min(1, c.v);
      if (c.brake > 0) {
        c.brake -= DT;
        acc = Math.min(acc, -3);
      }
      c.acc = Math.max(-MAX_BRAKE, acc);
    }
    for (let i = 0; i < size; i++) {
      const c = cars[i];
      const v0 = c.v;
      c.v = Math.max(0, v0 + c.acc * DT);
      c.x = (c.x + ((v0 + c.v) / 2) * DT) % RING;
    }
    ring.t += DT;
  };
  ring.smartId = () => ring.cars.reduce((m, c) => Math.min(m, c.id), Infinity);
  ring.meanSpeed = () => ring.cars.reduce((sum, c) => sum + c.v, 0) / ring.cars.length;
  return ring;
}
