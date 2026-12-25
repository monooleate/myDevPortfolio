// One speed scale for every picture on the page: standing (hot) to free (cool).
// Positions are fractions of the desired speed. On the dark page a standing car
// glows, on the light page it is the deepest colour: in both it stands out most.
const DARK = [
  [0, [255, 214, 110]],
  [0.12, [255, 138, 61]],
  [0.28, [244, 63, 110]],
  [0.5, [139, 63, 224]],
  [0.75, [63, 91, 255]],
  [1, [53, 194, 255]],
];
const LIGHT = [
  [0, [150, 12, 62]],
  [0.12, [222, 24, 72]],
  [0.28, [247, 104, 32]],
  [0.5, [158, 92, 232]],
  [0.75, [62, 96, 240]],
  [1, [20, 140, 220]],
];

export function speedColour(f, dark) {
  const stops = dark ? DARK : LIGHT;
  const x = Math.min(1, Math.max(0, f));
  let i = 1;
  while (i < stops.length - 1 && x > stops[i][0]) i++;
  const [a, ca] = stops[i - 1];
  const [b, cb] = stops[i];
  return ca.map((v, k) => Math.round(v + ((cb[k] - v) * (x - a)) / (b - a)));
}
export const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
export const scaleCss = (dark) =>
  `linear-gradient(90deg, ${(dark ? DARK : LIGHT).map(([p, c]) => `${css(c)} ${p * 100}%`).join(', ')})`;
/** 256 RGBA texels for the shader. */
export const rampTexels = (dark) =>
  Uint8Array.from({ length: 1024 }, (_, i) => (i % 4 === 3 ? 255 : speedColour(Math.floor(i / 4) / 255, dark)[i % 4]));
