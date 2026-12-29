// What the world looks like at a place of the road: colours and amounts.
import { KM } from './road.js';

// km left (minus: after today), then sky above, sky at the horizon, ground
const COLOURS = [
  [60, [255, 240, 208], [255, 252, 240], [255, 232, 190]],
  [59.9984, [255, 214, 150], [255, 238, 196], [240, 170, 90]],
  [59.992, [120, 34, 14], [200, 84, 30], [60, 18, 10]],
  [59.95, [10, 5, 10], [26, 10, 18], [5, 3, 8]],
  [59, [3, 3, 11], [10, 9, 28], [4, 4, 12]],
  [45, [5, 7, 26], [36, 24, 76], [6, 6, 20]],
  [25, [8, 7, 28], [66, 30, 80], [8, 6, 20]],
  [20.3, [14, 7, 20], [112, 42, 46], [16, 8, 14]],
  [19.7, [30, 9, 12], [236, 88, 30], [44, 14, 11]],
  [18.9, [30, 15, 20], [190, 86, 54], [36, 18, 18]],
  [17.4, [12, 24, 48], [120, 112, 118], [8, 30, 46]],
  [14.8, [10, 30, 58], [206, 144, 108], [9, 38, 54]],
  [10.8, [14, 38, 74], [186, 156, 128], [10, 42, 60]],
  [9.4, [20, 64, 122], [158, 198, 214], [12, 56, 82]],
  [5, [24, 74, 136], [196, 208, 200], [14, 62, 86]],
  [2.2, [28, 80, 140], [222, 214, 188], [22, 62, 62]],
  [1.8, [32, 82, 128], [228, 218, 178], [46, 72, 38]],
  [0.9, [34, 84, 122], [240, 212, 150], [44, 74, 34]],
  [0.29, [40, 78, 118], [242, 200, 136], [46, 68, 34]],
  [0.286, [70, 40, 30], [240, 130, 60], [40, 28, 22]],
  [0.272, [26, 20, 22], [122, 62, 42], [30, 25, 24]],
  [0.23, [38, 66, 108], [232, 178, 130], [50, 64, 34]],
  [0.03, [38, 58, 108], [250, 186, 116], [84, 74, 36]],
  [0.006, [24, 26, 66], [238, 128, 84], [54, 42, 28]],
  [0, [20, 24, 62], [246, 142, 92], [46, 38, 30]],
  [-0.6, [40, 78, 132], [250, 206, 150], [58, 68, 38]],
  [-3, [92, 124, 150], [255, 232, 186], [112, 98, 58]],
  [-5, [150, 142, 128], [255, 238, 200], [150, 116, 76]],
  [-9, [176, 136, 98], [255, 224, 170], [156, 102, 62]],
  [-20, [140, 70, 40], [255, 176, 98], [122, 62, 36]],
  [-28, [110, 24, 12], [255, 108, 44], [74, 24, 14]],
  [-33, [120, 18, 8], [255, 92, 32], [60, 14, 8]],
  [-35, [30, 6, 12], [120, 34, 30], [20, 8, 12]],
  [-37.5, [5, 6, 18], [24, 26, 52], [10, 11, 20]],
  [-43, [5, 8, 26], [40, 54, 98], [12, 16, 30]],
  [-47, [5, 9, 30], [58, 74, 122], [14, 20, 38]],
];
const mix = (a, b, t) => a + (b - a) * t;
export const ramp = (v, from, to) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function moodAt(km) {
  const left = KM - km;
  const far = -left; // km after today
  let i = 0;
  while (i < COLOURS.length - 2 && COLOURS[i + 1][0] > left) i++;
  const [from, ...a] = COLOURS[i];
  const [to, ...b] = COLOURS[i + 1];
  const t = Math.min(1, Math.max(0, (from - left) / (from - to)));
  const [top, low, ground] = a.map((c, j) => c.map((v, n) => mix(v, b[j][n], t) / 255));
  const between = (a1, a2, b1, b2) => ramp(left, a1, a2) * (1 - ramp(left, b1, b2));
  const night = ramp(far, 35, 38);
  const giant = ramp(far, 17, 33.1) ** 2;
  const gone = ramp(far, 33.4, 35.6);
  const day = ramp(left, 18, 13.5);
  return {
    left, top, low, ground,
    fog: 1 - ramp(km, 0.0014, 0.03),
    road: ramp(km, 0.004, 0.06),
    space: ramp(left, 19.75, 20.3),
    stars: Math.max(ramp(km, 0.8, 3.5) * (1 - 0.35 * ramp(left, 19.5, 17)) * (1 - ramp(left, 11.5, 8.8)), 0.25 * ramp(left, 0.01, 0.003) * (1 - ramp(far, 0.05, 0.5)), night),
    first: ramp(km, 0.9, 1.6) * (1 - ramp(km, 5, 9)),
    galaxy: ramp(km, 3.5, 13) * (1 - ramp(left, 20.4, 18.6)),
    lava: Math.max(between(20.1, 19.6, 19.3, 18.5), ramp(far, 26, 32) * (1 - ramp(far, 34, 37))),
    seaL: Math.max(between(19.2, 18.2, 2.12, 1.95), ramp(far, 42.6, 43.8)),
    seaR: Math.max(between(19.2, 18.2, 1.95, 1.7), ramp(far, 42.6, 43.8)),
    green: far > 0 ? 1 - ramp(far, 1, 3) : ramp(left, 2.02, 1.6) * (1 - 0.95 * between(0.287, 0.284, 0.27, 0.235)),
    dry: Math.max(0.6 * ramp(left, 0.08, 0.01) * (far > 0 ? 1 - ramp(far, 0.2, 0.6) : 1), ramp(far, 1.2, 4)),
    ridge: Math.max(0, 1 - ramp(left, 19.6, 20.2)),
    wood: far > 0 ? 1 - ramp(far, 1, 2.6) : ramp(left, 1.9, 1.2) * (1 - 0.8 * between(0.287, 0.284, 0.27, 0.235)) * (1 - 0.7 * ramp(left, 0.06, 0.012)),
    cloud: Math.max(ramp(left, 18.9, 17), 0) * (1 - ramp(far, 4, 9)),
    moon: between(19.8, 19.45, 13, 9.5),
    sun: Math.max(day * (1 - gone), night),
    sunY: far > 33.5 ? 0.13 : mix(mix(0.05, 0.13, ramp(left, 14, 6)) - 0.07 * ramp(left, 0.05, 0.004) * (far > 0 ? 1 - ramp(far, 0.05, 0.8) : 1) + 0.06 * ramp(far, 1, 8), 0.16, giant),
    sunX: far > 33.5 ? 0.1 : mix(0.2, 0.08, giant),
    sunR: far > 33.5 ? 0.0035 : 0.026 + 0.022 * ramp(far, 2, 17) + 0.62 * giant,
    giant: giant * (1 - gone),
    ember: night,
    flash: ramp(left, 0.2895, 0.2868) * (1 - ramp(left, 0.2866, 0.277)),
    lamp: Math.max(1 - ramp(left, 17, 12), ramp(left, 0.02, 0.004) * (1 - ramp(far, 0.05, 0.4)), night) * ramp(km, 0.05, 0.6),
    close: far > 0 ? 0 : ramp(-Math.log(Math.max(1e-9, left)), -Math.log(0.0032), -Math.log(0.0016)),
  };
}
