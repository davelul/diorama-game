/**
 * The lie of the land: knoll, brook, fields, bridge and where everything stands. Pure maths, no three.js.
 * def.ts (gameplay) and the art files both read from here, so what you see is what you walk on.
 */
import { clamp01, fbm2, noise2, smax, smooth } from '@/core/math';
import { Path, type P2 } from '@/sim/path';
import { gridHeight, shapeGround } from '../helpers';
import type { Bounds, PathDef, PlotDef } from '../types';

export const BOUNDS: Bounds = { type: 'rect', hx: 30, hz: 26, r: 3 };
export const WATER_Y = 0;
/** the windmill: centre of the tower, height of the knoll's top, which way the sails look (rad, 0 = +Z) */
export const MILL = { x: 3.6, z: -13.4, y: 4.3, r: 3.05, face: 0.30 };
/** the Lamp hangs in the mill's open door */
export const LAMP = { x: MILL.x + Math.sin(0.62) * 3.25, y: MILL.y + 1.75, z: MILL.z + Math.cos(0.62) * 3.25 };

// ---- roads: two ways in, one bridge, a hairpin up the knoll
const M: P2 = [-12.8, -3.4], SHARED: P2[] = [M, [-7.0, -5.7], [-1.6, -4.2], [5.2, -2.9], [11.8, -3.3], [15.9, -6.8], [14.0, -11.4], [9.9, -11.1], [7.0, -9.4]];
export const ROAD_A: P2[] = [[-30.6, -18.4], [-24, -19.3], [-17.4, -17.2], [-16.6, -11.6], [-21.6, -8.0], [-23.8, -2.8], [-20.2, 1.5], [-15.6, 0.2], ...SHARED];
export const ROAD_B: P2[] = [[8.6, 26.6], [10.4, 20.2], [6.4, 13.8], [-1.2, 12.0], [-6.8, 15.8], [-13.4, 16.4], [-16.8, 11.2], [-13.6, 5.6], [-11.6, 1.0], ...SHARED];
export const paths: PathDef[] = [{ pts: ROAD_A, width: 3 }, { pts: ROAD_B, width: 3 }];
export const P = paths.map((p) => new Path(p.pts, p.width));

// ---- the brook
export const BROOK: P2[] = [[-8.6, -31], [-8.3, -25], [-7.2, -19], [-7.9, -13], [-7.1, -6.5], [-4.4, -0.6], [1.5, 2.3], [8.5, 2.9], [15.5, 3.2], [20.6, 4.2], [23.9, 7.8], [24.0, 14], [22.4, 20], [22.8, 26], [23.2, 32]];
const brook = new Path(BROOK, 3.4);
/** distance to the middle of the brook, and how far down it that is */
export const brookAt = (x: number, z: number): { d: number; s: number } => brook.nearest(x, z);
export const brookPath = brook;
/** half width of the bed: narrow at the bridge, wide where the wheel turns and at the edge */
export const bedHalf = (s: number): number => { const n = noise2(s * 0.23, 4.4); return 1.2 + 0.45 * n + 0.25 * smooth(26, 36, s) + 0.55 * smooth(41, 47, s) * (1 - smooth(55, 61, s)) + 0.5 * smooth(66, 74, s); };

/** width of the slope between the bed and the field */
const bank = (s: number): number => 2.6 + 0.8 * smooth(24, 34, s);

// ---- the things that were built. rot = yaw, front along local +Z
export const PLACES = {
  /** the brother's water mill, wheel on its south wall */
  kvern: { x: 18.4, z: -0.35, rot: 0, hx: 1.75, hz: 1.35 },
  wheel: { x: 18.6, y: 1.42, z: 1.95, r: 1.82, w: 0.95 },
  house: { x: -25.4, z: 11.4, rot: Math.PI / 2 - 0.10, hx: 3.1, hz: 1.95 },
  barn: { x: -25.6, z: 19.4, rot: 0.10, hx: 2.5, hz: 3.2 },
  privy: { x: -28.0, z: 6.2, rot: 1.2, hx: 0.55, hz: 0.55 },
  hives: { x: -9.6, z: -17.6 },
  /** the wooden flume from the spring in the hill to the wheel; y = water level */
  flume: [[25.8, 5.15, -18.2], [25.9, 4.85, -12.5], [25.2, 4.5, -6.6], [24.2, 4.15, -1.2], [23.0, 3.95, 1.0], [21.2, 3.8, 1.95], [19.0, 3.7, 1.95]] as [number, number, number][],
  spring: { x: 25.7, z: -20.6 },
  scarecrow: { x: 3.4, z: 8.4 },
  brake: { x: -0.7, z: -12.3 },
};
export const plots: PlotDef[] = [
  // the back road
  { x: -21.6, z: -13.6, kind: 'std' }, { x: -13.2, z: -14.2, kind: 'std', bonus: 'high' }, { x: -27.3, z: -5.6, kind: 'std' }, { x: -18.9, z: -3.6, kind: 'std', bonus: 'high' }, { x: -21.4, z: 5.2, kind: 'std' },
  // the south road
  { x: -20.9, z: 13.0, kind: 'std' }, { x: -12.0, z: 11.2, kind: 'std' }, { x: -2.6, z: 16.4, kind: 'std' }, { x: 0.6, z: 8.2, kind: 'std' }, { x: 11.2, z: 14.0, kind: 'std' }, { x: -8.2, z: 4.6, kind: 'std' },
  // the knoll
  { x: -1.3, z: -8.2, kind: 'std', bonus: 'high' }, { x: 3.6, z: -6.6, kind: 'std' }, { x: 11.2, z: -7.2, kind: 'std' }, { x: 19.6, z: -7.6, kind: 'std' }, { x: 17.6, z: -14.0, kind: 'std', bonus: 'high' },
];
const barricade = (path: number, s: number): PlotDef => { const q = P[path].at(s); return { x: q.x, z: q.z, rot: Math.atan2(q.tx, q.tz), kind: 'path' }; };
plots.push(barricade(0, 34), barricade(1, 38), barricade(0, P[0].length - 30));

// ---- ground
const bump = (x: number, z: number, cx: number, cz: number, r: number): number => Math.exp((-1.6 * ((x - cx) ** 2 + (z - cz) ** 2)) / (r * r));
function terrain(x: number, z: number): number {
  const n = fbm2(x * 0.09 + 3, z * 0.09, 4);
  let h = 1.45 + n * 0.55 + 0.35 * smooth(6, -10, z) + 0.022 * Math.max(0, -x - 8);
  // hills in the back corners: birches on the left one, the spring in the right one
  h += 2.3 * bump(x, z, -25, -25.5, 7.5) + 1.5 * bump(x, z, -14.5, -26, 6) + 4.0 * bump(x, z, 26, -23, 7.2) + 1.7 * bump(x, z, 15.5, -24.5, 7);
  // two gentle rises with a view
  h += 0.9 * bump(x, z, -18.9, -3.6, 3.6) + 0.7 * bump(x, z, -13.4, -14.4, 3.6);
  // the knoll
  const r = Math.hypot(x - MILL.x, z - MILL.z) + (noise2(x * 0.4, z * 0.4) - 0.5) * 0.9;
  h = smax(h, MILL.y - 0.012 * r - 3.9 * smooth(5.0, 11.4, r), 0.5);
  return h;
}
/** road height along the shared stretch, measured back from the mill door */
const CLIMB: P2[] = [[0, 4.25], [3, 4.2], [8.5, 3.85], [14, 3.2], [20, 2.7], [27, 2.35], [33, 2.05], [40, 1.75]];
const climb = (e: number): number => { let i = 0; while (i < CLIMB.length - 2 && CLIMB[i + 1][0] < e) i++; const [a, u] = CLIMB[i], [b, v] = CLIMB[i + 1]; return u + (v - u) * clamp01((e - a) / (b - a)); };
const dry = shapeGround(terrain, paths, plots, { shoulder: 1.9, profile: (p, s, h) => { const e = P[p].length - s; return h + (climb(e) - h) * smooth(46, 40, e); } });
/** the ground without the bridge: what the terrain mesh and the brook's bed show */
export const ground = gridHeight((x, z) => {
  let h = dry(x, z); const { d, s } = brookAt(x, z), w = bedHalf(s); if (d > w + 4) return h;
  const j = (noise2(x * 0.8, z * 0.8) - 0.5) * 0.7, k = smooth(w + bank(s), w - 0.5, d + j); const pool = 0.55 * Math.exp(-(((x - 18.2) / 2.6) ** 2 + ((z - 2.4) / 1.4) ** 2));
  const bed = -0.46 - 0.12 * noise2(x * 0.5, z * 0.5) - pool; h += (bed - h) * k; return h;
}, 34, 30);

// ---- the bridge: deck along the shared road, humped over the water
export const BRIDGE = (() => { const A = P[0]; let bs = 0, bd = 1e9; for (let s = 40; s < A.length - 25; s += 0.25) { const q = A.at(s), d = brookAt(q.x, q.z).d; if (d < bd) { bd = d; bs = s; } } const q = A.at(bs); return { s: bs, x: q.x, z: q.z, tx: q.tx, tz: q.tz, rot: Math.atan2(q.tx, q.tz), half: 3.9, w: 1.75, y0: 1.78, rise: 0.78 }; })();
/** local coordinates on the bridge: u along the road, v across it */
export const onBridge = (x: number, z: number): { u: number; v: number } => { const dx = x - BRIDGE.x, dz = z - BRIDGE.z; return { u: dx * BRIDGE.tx + dz * BRIDGE.tz, v: dx * BRIDGE.tz - dz * BRIDGE.tx }; };
export const deckY = (u: number): number => { const t = Math.min(1, Math.abs(u) / BRIDGE.half); return BRIDGE.y0 + BRIDGE.rise * (1 - t * t * (3 - 2 * t)); };
export function height(x: number, z: number): number {
  const h = ground(x, z); const dx = x - BRIDGE.x, dz = z - BRIDGE.z; if (dx * dx + dz * dz > 30) return h;
  const { u, v } = onBridge(x, z), a = Math.abs(u); if (a > BRIDGE.half + 0.6 || Math.abs(v) > BRIDGE.w) return h; const y = deckY(u); return a <= BRIDGE.half ? Math.max(h, y) : Math.max(h, h + (y - h) * smooth(BRIDGE.half + 0.6, BRIDGE.half, a));
}
/** the wheel pool is the only place out of your depth */
export function blocked(x: number, z: number): boolean { return Math.abs(x) > 29.3 || Math.abs(z) > 25.3 || height(x, z) < WATER_Y - 0.72; }
