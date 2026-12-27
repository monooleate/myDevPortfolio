// Small seeded random generator (mulberry32), so runs and tests repeat exactly.
export function createRandom(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let spare = null;
  /** Standard normal (Box–Muller). */
  next.normal = () => {
    if (spare !== null) {
      const s = spare;
      spare = null;
      return s;
    }
    const r = Math.sqrt(-2 * Math.log(1 - next()));
    const f = 2 * Math.PI * next();
    spare = r * Math.sin(f);
    return r * Math.cos(f);
  };
  /** Gamma variable with the given mean and coefficient of variation (cv = 1: exponential). */
  next.gamma = (mean, cv) => {
    if (cv <= 0.001) return mean;
    const shape = 1 / (cv * cv);
    const d = shape - 1 / 3; // Marsaglia–Tsang, needs shape >= 1, i.e. cv <= 1
    const c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = next.normal();
      const v = (1 + c * x) ** 3;
      if (v <= 0) continue;
      if (Math.log(1 - next()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return (mean * d * v) / shape;
    }
  };
  return next;
}
