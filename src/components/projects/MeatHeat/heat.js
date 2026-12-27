// Heat soaking into a long round piece of meat (radial conduction), heated by
// hot air and radiation, cooled by the water evaporating from its surface.
// SI units inside; the page works in mm, °C and hours.

const SIGMA = 5.67e-8;
export const MEAT = {
  diffusivity: 1.3e-7, // m²/s
  conductivity: 0.45, // W/mK
  convection: 6, // W/m²K, still air in a closed cooker
  emissivity: 0.9,
  latent: 2.35e6, // J/kg
  vapour: 3000, // Pa, water vapour already in the air of the cooker
  wet: 0.3, // how much of a fresh surface evaporates like open water
  dry: 0.2, // share of the weight lost when the crust has halved the evaporation
};
const RHO_C = MEAT.conductivity / MEAT.diffusivity;
const SHELLS = 32;

/** Saturation pressure of water in Pa (Magnus). */
export const saturation = (T) => 610.94 * Math.exp((17.625 * T) / (T + 243.04));
/** kg/m²s of water leaving a surface at T; follows from the convection (Lewis relation). */
export const evaporation = (T, wetness) => {
  const h = MEAT.convection / (1.0 * 1007 * 0.9); // m/s
  const density = (p) => p / (461.5 * (T + 273.15));
  return Math.max(0, wetness * h * (density(saturation(Math.min(T, 100))) - density(MEAT.vapour)));
};

/**
 * One whole cook. wrapAt: core temperature at which it is wrapped in foil
 * (null: never). Stops when the core reaches `target`, or after `maxHours`.
 */
export function cook({ thickness = 110, air = 110, start = 5, target = 90, wrapAt = null, maxHours = 48 }) {
  const R = thickness / 2000;
  const dr = R / SHELLS;
  const T = new Float64Array(SHELLS).fill(start);
  const volume = Array.from({ length: SHELLS }, (_, i) => (2 * i + 1) * dr * dr); // × π
  const dt = Math.min(20, (0.2 * dr * dr) / MEAT.diffusivity);
  const every = Math.max(1, Math.round(120 / dt)); // a frame about every 2 minutes
  const frames = [];
  const full = (R * 1050) / 2; // kg of meat behind each m² of surface
  let lost = 0;
  let wrapped = null;
  let surface = start;
  let t = 0;
  const shot = () => frames.push({ t: t / 3600, core: T[0], surface, lost: lost / full, T: Float32Array.from(T) });
  shot();
  for (let n = 1; t < maxHours * 3600; n++) {
    if (wrapAt !== null && wrapped === null && T[0] >= wrapAt) wrapped = t / 3600;
    // the surface itself holds no heat: what arrives there goes in or evaporates
    const inward = (2 * MEAT.conductivity) / dr;
    const wetness = wrapped === null ? MEAT.wet / (1 + (lost / full / MEAT.dry) ** 8) : 0;
    const radiation = (s) => MEAT.emissivity * SIGMA * ((air + 273.15) ** 2 + (s + 273.15) ** 2) * (air + s + 546.3);
    const rest = (s) => (MEAT.convection + radiation(s)) * (air - s) - MEAT.latent * evaporation(s, wetness) - inward * (s - T[SHELLS - 1]);
    for (let k = 0; k < 4; k++) {
      const slope = (rest(surface + 0.05) - rest(surface - 0.05)) / 0.1;
      surface -= rest(surface) / slope;
    }
    lost += evaporation(surface, wetness) * dt;
    let flowIn = 0; // from shell i-1 into shell i, per π·2 and unit length
    for (let i = 0; i < SHELLS; i++) {
      const out = i + 1 < SHELLS
        ? MEAT.conductivity * (i + 1) * (T[i + 1] - T[i])
        : inward * (surface - T[i]) * R;
      T[i] += ((out - flowIn) * 2 * dt) / (RHO_C * volume[i]);
      flowIn = out;
    }
    t += dt;
    const done = T[0] >= target;
    if (n % every === 0 || done) shot();
    if (done) break;
  }
  const last = frames[frames.length - 1];
  return {
    frames,
    wrapped,
    done: last.core >= target ? last.t : null,
    hours: last.t,
    stall: findStall(frames),
    loss: last.lost, // share of the starting weight that evaporated
  };
}

/** The longest stretch between 45 and 85 °C where the core gains under 4 °C an hour. */
export function findStall(frames) {
  let best = null;
  let from = null;
  for (let i = 0; i < frames.length; i++) {
    const a = frames[Math.max(0, i - 8)];
    const b = frames[Math.min(frames.length - 1, i + 8)];
    const slow = frames[i].core > 45 && frames[i].core < 85 && (b.core - a.core) / (b.t - a.t) < 4;
    if (slow && from === null) from = i;
    if ((!slow || i === frames.length - 1) && from !== null) {
      const s = { from: frames[from].t, to: frames[i].t, core: frames[Math.floor((from + i) / 2)].core };
      if (!best || s.to - s.from > best.to - best.from) best = s;
      from = null;
    }
  }
  return best && best.to - best.from > 0.25 ? best : null;
}

/** The frame at a given hour, between two stored ones. */
export function frameAt(frames, hour) {
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (frames[m].t <= hour) lo = m;
    else hi = m;
  }
  const [a, b] = [frames[lo], frames[hi]];
  const f = hi === lo ? 0 : Math.min(1, Math.max(0, (hour - a.t) / (b.t - a.t)));
  const mix = (x, y) => x + (y - x) * f;
  return { t: mix(a.t, b.t), core: mix(a.core, b.core), surface: mix(a.surface, b.surface), lost: mix(a.lost, b.lost), T: a.T.map((v, i) => mix(v, b.T[i])) };
}
