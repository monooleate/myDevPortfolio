import { parseRle } from './life.js';

// cell: preferred cell size in CSS pixels; pace: steps per second
export const PATTERNS = [
  { id: 'glider', rle: 'bob$2bo$3o!', cell: 16, pace: 10 },
  { id: 'ship', rle: 'bo2bo$o4b$o3bo$4o!', cell: 14, pace: 12 },
  { id: 'pulsar', rle: '2b3o3b3o2$o4bobo4bo$o4bobo4bo$o4bobo4bo$2b3o3b3o2$2b3o3b3o$o4bobo4bo$o4bobo4bo$o4bobo4bo2$2b3o3b3o!', cell: 16, pace: 4 },
  { id: 'penta', rle: '2bo4bo$2ob4ob2o$2bo4bo!', cell: 16, pace: 8 },
  { id: 'gun', rle: '24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob2o4bobo$10bo5bo7bo$11bo3bo$12b2o!', cell: 9, pace: 30 },
  { id: 'rpent', rle: 'b2o$2o$bo!', cell: 6, pace: 40 },
  { id: 'acorn', rle: 'bo$3bo$2o2b3o!', cell: 4, pace: 60 },
  { id: 'diehard', rle: '6bo$2o$bo3b3o!', cell: 12, pace: 15 },
  { id: 'replicator', rle: '2b3o$bo2bo$o3bo$o2bo$3o!', rule: 'B36/S23', cell: 6, pace: 12 },
].map((p) => ({ rule: 'B3/S23', ...p, shape: parseRle(p.rle) }));

// Each rule starts from a random patch; box: its side in cells (0: whole field).
export const RULES = [
  { id: 'conway', rule: 'B3/S23', box: 0, density: 0.3, pace: 15 },
  { id: 'highlife', rule: 'B36/S23', box: 0, density: 0.3, pace: 15 },
  { id: 'daynight', rule: 'B3678/S34678', box: 0, density: 0.5, pace: 15 },
  { id: 'coral', rule: 'B3/S45678', box: 14, density: 0.55, pace: 60 },
  { id: 'maze', rule: 'B3/S12345', box: 8, density: 0.5, pace: 20 },
  { id: 'seeds', rule: 'B2/S', box: 4, density: 0.4, pace: 15 },
];
