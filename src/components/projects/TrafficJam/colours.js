// One speed scale for every picture on the page: standing (hot) to free (cool).
// Positions are fractions of the desired speed.
const STOPS = [
  [0, [255, 214, 110]],
  [0.12, [255, 138, 61]],
  [0.28, [244, 63, 110]],
  [0.5, [139, 63, 224]],
  [0.75, [63, 91, 255]],
  [1, [53, 194, 255]],
];

export function speedColour(f) {
  const x = Math.min(1, Math.max(0, f));
  let i = 1;
  while (i < STOPS.length - 1 && x > STOPS[i][0]) i++;
  const [a, ca] = STOPS[i - 1];
  const [b, cb] = STOPS[i];
  return ca.map((v, k) => Math.round(v + ((cb[k] - v) * (x - a)) / (b - a)));
}
export const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
export const SCALE_CSS = `linear-gradient(90deg, ${STOPS.map(([p, c]) => `${css(c)} ${p * 100}%`).join(', ')})`;
/** 256 RGBA texels for the shader. */
export const rampTexels = () =>
  Uint8Array.from({ length: 1024 }, (_, i) => (i % 4 === 3 ? 255 : speedColour(Math.floor(i / 4) / 255)[i % 4]));
